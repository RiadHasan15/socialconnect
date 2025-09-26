import { NextRequest, NextResponse } from 'next/server';
import RateLimitingService from '../helpers/rateLimitingService';
import AbusePreventionService from '../helpers/abusePreventionService';

/**
 * Comprehensive Rate Limiting Middleware
 * Integrates rate limiting with abuse prevention
 */
export class RateLimitMiddleware {
  /**
   * Main middleware function for API routes
   */
  static async withRateLimit(
    req: NextRequest,
    options: RateLimitOptions = {}
  ): Promise<NextResponse | null> {
    try {
      const endpoint = options.endpoint || this.extractEndpoint(req);
      const userId = options.userId || await this.extractUserId(req);
      const userTier = options.userTier || await this.extractUserTier(req, userId);

      // Step 1: Check basic rate limiting
      const rateLimitResult = await RateLimitingService.checkRateLimit(req, endpoint, {
        userId,
        userTier,
        customKey: options.customKey,
        fileSize: options.fileSize,
      });

      if (!rateLimitResult.allowed) {
        return this.createRateLimitResponse(rateLimitResult);
      }

      // Step 2: Detect suspicious patterns
      const suspiciousPatterns = RateLimitingService.detectSuspiciousPatterns(req, {
        userId,
        endpoint,
        action: options.action || 'api_request',
      });

      // Step 3: If suspicious patterns detected, run abuse prevention
      if (suspiciousPatterns.length > 0) {
        const abuseCheck = await AbusePreventionService.detectAbuse(req, {
          type: this.mapEndpointToAction(endpoint),
          content: options.content,
          amount: options.amount,
          targetId: options.targetId,
          metadata: { endpoint, suspiciousPatterns },
        }, {
          userId,
          userTier,
          accountAge: options.accountAge,
          username: options.username,
        });

        if (abuseCheck.shouldBlock) {
          return this.createAbuseBlockResponse(abuseCheck);
        }

        // If not blocked but flagged, add warning headers
        if (abuseCheck.isAbusive) {
          return this.createAbuseWarningResponse(abuseCheck);
        }
      }

      // Step 4: Apply progressive rate limiting for new accounts
      if (options.accountAge !== undefined && options.accountAge < 7) {
        const progressiveLimit = RateLimitingService.getProgressiveLimit(
          endpoint,
          options.accountAge,
          userTier
        );

        if (progressiveLimit) {
          const progressiveCheck = await RateLimitingService.checkRateLimit(req, `${endpoint}:progressive`, {
            userId,
            userTier,
            customKey: `progressive:${userId}`,
          });

          if (!progressiveCheck.allowed) {
            return this.createProgressiveLimitResponse(progressiveCheck, options.accountAge);
          }
        }
      }

      // Request allowed - add rate limit headers to response
      return null; // No blocking response, continue with request
    } catch (error) {
      console.error('[Rate Limit Middleware] Error:', error);
      // On error, allow request but log for monitoring
      return null;
    }
  }

  /**
   * Specialized middleware for financial operations
   */
  static async withFinancialRateLimit(
    req: NextRequest,
    options: FinancialRateLimitOptions
  ): Promise<NextResponse | null> {
    const baseOptions: RateLimitOptions = {
      ...options,
      endpoint: `financial.${options.operation}`,
      action: 'financial_transaction',
    };

    // Additional financial-specific checks
    const result = await this.withRateLimit(req, baseOptions);
    if (result) return result;

    // Check for velocity-based limits (cumulative amount over time)
    if (options.amount && options.userId) {
      const velocityCheck = await this.checkVelocityLimits(
        options.userId,
        options.amount,
        options.operation
      );

      if (!velocityCheck.allowed) {
        return NextResponse.json(
          {
            error: 'VELOCITY_LIMIT_EXCEEDED',
            message: 'Transaction velocity limit exceeded',
            retryAfter: velocityCheck.retryAfter,
            details: velocityCheck.details,
          },
          {
            status: 429,
            headers: {
              'Retry-After': velocityCheck.retryAfter?.toString() || '3600',
              'X-RateLimit-Type': 'velocity',
            },
          }
        );
      }
    }

    return null;
  }

  /**
   * Specialized middleware for content operations
   */
  static async withContentRateLimit(
    req: NextRequest,
    options: ContentRateLimitOptions
  ): Promise<NextResponse | null> {
    const baseOptions: RateLimitOptions = {
      ...options,
      endpoint: `content.${options.contentType}`,
      action: 'content_creation',
    };

    const result = await this.withRateLimit(req, baseOptions);
    if (result) return result;

    // Additional content-specific checks
    if (options.content) {
      // Check content quality score
      const qualityScore = await this.assessContentQuality(options.content);
      if (qualityScore < 0.3) {
        return NextResponse.json(
          {
            error: 'LOW_QUALITY_CONTENT',
            message: 'Content quality is too low',
            suggestions: [
              'Add more descriptive text',
              'Avoid excessive repetition',
              'Use proper grammar and spelling',
            ],
          },
          { status: 400 }
        );
      }

      // Check for duplicate content across platform
      const duplicateCheck = await this.checkForDuplicateContent(
        options.content,
        options.userId
      );
      if (duplicateCheck.isDuplicate) {
        return NextResponse.json(
          {
            error: 'DUPLICATE_CONTENT',
            message: 'Similar content already exists',
            similarity: duplicateCheck.similarity,
            existingContent: duplicateCheck.existingContent,
          },
          { status: 409 }
        );
      }
    }

    return null;
  }

  /**
   * WebSocket connection rate limiting
   */
  static async checkWebSocketRateLimit(
    req: NextRequest,
    options: WebSocketRateLimitOptions
  ): Promise<{ allowed: boolean; reason?: string; retryAfter?: number }> {
    const endpoint = `websocket.${options.type}`;
    
    const rateLimitResult = await RateLimitingService.checkRateLimit(req, endpoint, {
      userId: options.userId,
      userTier: options.userTier,
      customKey: `ws:${options.type}:${options.userId}`,
    });

    return {
      allowed: rateLimitResult.allowed,
      reason: rateLimitResult.reason,
      retryAfter: rateLimitResult.retryAfter || undefined,
    };
  }

  /**
   * Bulk operation rate limiting
   */
  static async withBulkOperationLimit(
    req: NextRequest,
    options: BulkOperationOptions
  ): Promise<NextResponse | null> {
    const endpoint = `bulk.${options.operation}`;
    
    // Check if user is allowed to perform bulk operations
    if (!options.userTier || !['pro', 'elite', 'creator', 'admin'].includes(options.userTier)) {
      return NextResponse.json(
        {
          error: 'BULK_OPERATION_NOT_ALLOWED',
          message: 'Bulk operations require premium account',
          upgradeUrl: '/upgrade',
        },
        { status: 403 }
      );
    }

    // Apply stricter rate limiting for bulk operations
    const rateLimitResult = await RateLimitingService.checkRateLimit(req, endpoint, {
      userId: options.userId,
      userTier: options.userTier,
      customKey: `bulk:${options.operation}:${options.userId}`,
    });

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        {
          error: 'BULK_RATE_LIMIT_EXCEEDED',
          message: 'Bulk operation rate limit exceeded',
          retryAfter: rateLimitResult.retryAfter,
          maxBulkSize: this.getMaxBulkSize(options.userTier),
        },
        {
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '3600',
            'X-RateLimit-Type': 'bulk',
          },
        }
      );
    }

    // Check bulk size limits
    if (options.itemCount > this.getMaxBulkSize(options.userTier)) {
      return NextResponse.json(
        {
          error: 'BULK_SIZE_EXCEEDED',
          message: `Maximum bulk size is ${this.getMaxBulkSize(options.userTier)} items`,
          maxBulkSize: this.getMaxBulkSize(options.userTier),
          currentSize: options.itemCount,
        },
        { status: 413 }
      );
    }

    return null;
  }

  /**
   * Helper methods
   */
  private static extractEndpoint(req: NextRequest): string {
    const pathname = req.nextUrl.pathname;
    const segments = pathname.split('/').filter(Boolean);
    
    if (segments[0] === 'api') {
      return segments.slice(1).join('.');
    }
    
    return segments.join('.');
  }

  private static async extractUserId(req: NextRequest): Promise<string | undefined> {
    // Extract from authorization header, session, or JWT token
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      // Decode JWT or session token to get user ID
      // This is a mock implementation
      return 'user_123';
    }
    return undefined;
  }

  private static async extractUserTier(req: NextRequest, userId?: string): Promise<'free' | 'pro' | 'elite' | 'creator' | 'admin'> {
    // Query database for user tier based on userId
    // This is a mock implementation
    return 'free';
  }

  private static mapEndpointToAction(endpoint: string): any {
    const actionMap: Record<string, any> = {
      'posts.create': 'content_creation',
      'comments.create': 'content_creation',
      'tips.send': 'financial_transaction',
      'reports.create': 'report_content',
      'profile.update': 'profile_update',
      'follows.create': 'social_interaction',
      'likes.create': 'social_interaction',
    };

    return actionMap[endpoint] || 'content_creation';
  }

  private static createRateLimitResponse(result: any): NextResponse {
    const status = result.reason === 'IP_BANNED' || result.reason === 'USER_BANNED' ? 403 : 429;
    
    return NextResponse.json(
      {
        error: result.reason,
        message: this.getRateLimitMessage(result.reason),
        retryAfter: result.retryAfter,
        remaining: result.remaining,
        resetTime: result.resetTime,
        banInfo: result.banInfo,
      },
      {
        status,
        headers: {
          'Retry-After': result.retryAfter?.toString() || '60',
          'X-RateLimit-Remaining': result.remaining?.toString() || '0',
          'X-RateLimit-Reset': result.resetTime?.toString() || '0',
        },
      }
    );
  }

  private static createAbuseBlockResponse(abuseCheck: any): NextResponse {
    return NextResponse.json(
      {
        error: 'ABUSE_DETECTED',
        message: 'Request blocked due to abuse detection',
        confidence: abuseCheck.confidence,
        patterns: abuseCheck.patterns.map((p: any) => ({
          type: p.type,
          severity: p.severity,
          description: p.description,
        })),
        recommendations: abuseCheck.recommendations,
        appealUrl: '/appeal',
      },
      {
        status: 403,
        headers: {
          'X-Abuse-Detection': 'blocked',
          'X-Abuse-Confidence': abuseCheck.confidence.toString(),
        },
      }
    );
  }

  private static createAbuseWarningResponse(abuseCheck: any): NextResponse {
    return NextResponse.json(
      {
        warning: 'SUSPICIOUS_ACTIVITY',
        message: 'Suspicious activity detected',
        confidence: abuseCheck.confidence,
        patterns: abuseCheck.patterns.map((p: any) => p.type),
      },
      {
        status: 200,
        headers: {
          'X-Abuse-Detection': 'warning',
          'X-Abuse-Confidence': abuseCheck.confidence.toString(),
        },
      }
    );
  }

  private static createProgressiveLimitResponse(result: any, accountAge: number): NextResponse {
    return NextResponse.json(
      {
        error: 'PROGRESSIVE_RATE_LIMIT',
        message: 'New account rate limit applied',
        accountAge,
        retryAfter: result.retryAfter,
        upgradeMessage: 'Account limits will increase as your account matures',
      },
      {
        status: 429,
        headers: {
          'Retry-After': result.retryAfter?.toString() || '300',
          'X-RateLimit-Type': 'progressive',
          'X-Account-Age': accountAge.toString(),
        },
      }
    );
  }

  private static async checkVelocityLimits(
    userId: string,
    amount: number,
    operation: string
  ): Promise<{ allowed: boolean; retryAfter?: number; details?: any }> {
    // Mock implementation - would check cumulative transaction amounts
    // Example: Max $1000 in tips per day, $5000 per week
    return { allowed: true };
  }

  private static async assessContentQuality(content: string): Promise<number> {
    // Mock implementation - would use AI to assess content quality
    if (content.length < 10) return 0.2;
    if (content.split(' ').length < 3) return 0.3;
    return 0.8;
  }

  private static async checkForDuplicateContent(
    content: string,
    userId?: string
  ): Promise<{ isDuplicate: boolean; similarity?: number; existingContent?: string }> {
    // Mock implementation - would check against existing content
    return { isDuplicate: false };
  }

  private static getMaxBulkSize(userTier: string): number {
    const limits: Record<string, number> = {
      free: 10,
      pro: 50,
      elite: 100,
      creator: 200,
      admin: 1000,
    };
    return limits[userTier] || limits.free;
  }

  private static getRateLimitMessage(reason: string): string {
    const messages: Record<string, string> = {
      RATE_LIMIT_EXCEEDED: 'Too many requests. Please try again later.',
      SIZE_LIMIT_EXCEEDED: 'Upload size limit exceeded for your account tier.',
      IP_BANNED: 'Your IP address has been temporarily banned due to violations.',
      USER_BANNED: 'Your account has been temporarily restricted due to violations.',
      NO_LIMIT: 'Request allowed.',
      WITHIN_LIMIT: 'Request allowed.',
    };
    return messages[reason] || 'Rate limit applied.';
  }

  /**
   * Cleanup expired data
   */
  static cleanup(): void {
    RateLimitingService.cleanup();
  }

  /**
   * Get comprehensive statistics
   */
  static getStatistics(): RateLimitStatistics {
    const rateLimitStats = RateLimitingService.getStatistics();
    const abuseStats = AbusePreventionService.getAbuseStatistics();

    return {
      ...rateLimitStats,
      abuse: abuseStats,
      timestamp: Date.now(),
    };
  }
}

// Type definitions
interface RateLimitOptions {
  endpoint?: string;
  userId?: string;
  userTier?: 'free' | 'pro' | 'elite' | 'creator' | 'admin';
  customKey?: string;
  fileSize?: number;
  action?: string;
  content?: string;
  amount?: number;
  targetId?: string;
  accountAge?: number;
  username?: string;
}

interface FinancialRateLimitOptions extends RateLimitOptions {
  operation: 'tip' | 'subscription' | 'coin-purchase' | 'withdrawal';
  amount: number;
}

interface ContentRateLimitOptions extends RateLimitOptions {
  contentType: 'post' | 'comment' | 'upload' | 'message';
  content: string;
}

interface WebSocketRateLimitOptions {
  type: 'chat' | 'notifications' | 'live-stream';
  userId: string;
  userTier?: 'free' | 'pro' | 'elite' | 'creator' | 'admin';
}

interface BulkOperationOptions {
  operation: 'follow' | 'message' | 'upload' | 'delete';
  userId: string;
  userTier: 'free' | 'pro' | 'elite' | 'creator' | 'admin';
  itemCount: number;
}

interface RateLimitStatistics {
  totalRequests: number;
  blockedRequests: number;
  activeStores: number;
  bannedIPs: number;
  bannedUsers: number;
  endpointStats: Record<string, any>;
  abuse?: any;
  timestamp: number;
}

export default RateLimitMiddleware;
