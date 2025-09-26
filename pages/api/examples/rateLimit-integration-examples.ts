// Example API routes with integrated rate limiting and abuse prevention
// pages/api/posts/create.ts

import { NextRequest, NextResponse } from 'next/server';
import RateLimitMiddleware from '../../../middleware/rateLimitMiddleware';
import APIUsageTrackingService from '../../../helpers/apiUsageTrackingService';
import { InputSanitizer } from '../../../helpers/inputValidation';

async function POST(req: NextRequest) {
  const startTime = Date.now();
  let rateLimited = false;
  let blocked = false;
  let statusCode = 200;

  try {
    // Extract user info (mock implementation)
    const userId = await extractUserId(req);
    const userTier = await extractUserTier(req, userId);
    const accountAge = await getAccountAge(userId);

    // Parse request body
    const body = await req.json();
    const { content, images, isExclusive } = body;

    // Step 1: Apply rate limiting and abuse prevention
    const rateLimitResult = await RateLimitMiddleware.withContentRateLimit(req, {
      contentType: 'post',
      content,
      userId,
      userTier,
      accountAge,
      fileSize: images ? images.reduce((sum: number, img: any) => sum + (img.size || 0), 0) : 0,
    });

    if (rateLimitResult) {
      rateLimited = true;
      statusCode = rateLimitResult.status;
      
      // Track the rate limited request
      APIUsageTrackingService.trackRequest(req, {
        endpoint: 'posts.create',
        userId,
        userTier,
        responseTime: Date.now() - startTime,
        statusCode,
        rateLimited: true,
      });

      return rateLimitResult;
    }

    // Step 2: Input validation and sanitization
    const sanitizedContent = InputSanitizer.sanitizeHTML(content);
    
    // Step 3: Create the post (mock implementation)
    const post = await createPost({
      userId,
      content: sanitizedContent,
      images,
      isExclusive,
    });

    // Step 4: Track successful request
    APIUsageTrackingService.trackRequest(req, {
      endpoint: 'posts.create',
      userId,
      userTier,
      responseTime: Date.now() - startTime,
      statusCode: 201,
      fileSize: images ? images.reduce((sum: number, img: any) => sum + (img.size || 0), 0) : 0,
    });

    return NextResponse.json(
      { success: true, post },
      { status: 201 }
    );

  } catch (error) {
    statusCode = 500;
    console.error('[API] Post creation error:', error);

    // Track failed request
    APIUsageTrackingService.trackRequest(req, {
      endpoint: 'posts.create',
      responseTime: Date.now() - startTime,
      statusCode,
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// pages/api/financial/tip.ts
async function POST_TIP(req: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;

  try {
    const userId = await extractUserId(req);
    const userTier = await extractUserTier(req, userId);
    const body = await req.json();
    const { recipientId, amount, message } = body;

    // Apply financial rate limiting with velocity checks
    const rateLimitResult = await RateLimitMiddleware.withFinancialRateLimit(req, {
      operation: 'tip',
      amount,
      userId,
      userTier,
      targetId: recipientId,
      content: message,
    });

    if (rateLimitResult) {
      statusCode = rateLimitResult.status;
      
      APIUsageTrackingService.trackRequest(req, {
        endpoint: 'financial.tip',
        userId,
        userTier,
        responseTime: Date.now() - startTime,
        statusCode,
        rateLimited: true,
      });

      return rateLimitResult;
    }

    // Process the tip
    const tip = await processTip({
      senderId: userId,
      recipientId,
      amount,
      message: InputSanitizer.sanitizeHTML(message),
    });

    APIUsageTrackingService.trackRequest(req, {
      endpoint: 'financial.tip',
      userId,
      userTier,
      responseTime: Date.now() - startTime,
      statusCode: 201,
    });

    return NextResponse.json(
      { success: true, tip },
      { status: 201 }
    );

  } catch (error) {
    statusCode = 500;
    console.error('[API] Tip processing error:', error);

    APIUsageTrackingService.trackRequest(req, {
      endpoint: 'financial.tip',
      responseTime: Date.now() - startTime,
      statusCode,
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// pages/api/bulk/follow.ts
async function POST_BULK_FOLLOW(req: NextRequest) {
  const startTime = Date.now();
  
  try {
    const userId = await extractUserId(req);
    const userTier = await extractUserTier(req, userId);
    const body = await req.json();
    const { userIds } = body;

    // Check if user ID exists
    if (!userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Apply bulk operation limits
    const rateLimitResult = await RateLimitMiddleware.withBulkOperationLimit(req, {
      operation: 'follow',
      userId,
      userTier,
      itemCount: userIds.length,
    });

    if (rateLimitResult) {
      APIUsageTrackingService.trackRequest(req, {
        endpoint: 'bulk.follow',
        userId,
        userTier,
        responseTime: Date.now() - startTime,
        statusCode: rateLimitResult.status,
        rateLimited: true,
      });

      return rateLimitResult;
    }

    // Process bulk follows
    const results = await processBulkFollows(userId, userIds);

    APIUsageTrackingService.trackRequest(req, {
      endpoint: 'bulk.follow',
      userId,
      userTier,
      responseTime: Date.now() - startTime,
      statusCode: 200,
    });

    return NextResponse.json({ success: true, results });

  } catch (error) {
    console.error('[API] Bulk follow error:', error);

    APIUsageTrackingService.trackRequest(req, {
      endpoint: 'bulk.follow',
      responseTime: Date.now() - startTime,
      statusCode: 500,
    });

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// pages/api/analytics/rate-limiting.ts
async function GET_ANALYTICS(req: NextRequest) {
  try {
    const userId = await extractUserId(req);
    const userTier = await extractUserTier(req, userId);

    // Only allow admin users to access analytics
    if (userTier !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const endpoint = searchParams.get('endpoint');
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');

    const timeRange = startTime && endTime ? {
      start: parseInt(startTime),
      end: parseInt(endTime),
    } : undefined;

    // Get comprehensive analytics
    const analytics = {
      endpoint: endpoint ? 
        APIUsageTrackingService.getEndpointAnalytics(endpoint, timeRange) :
        APIUsageTrackingService.getEndpointAnalytics(undefined, timeRange),
      system: APIUsageTrackingService.getSystemStatistics(),
      rateLimitingEffectiveness: APIUsageTrackingService.getRateLimitingEffectiveness(),
      rateLimitStats: RateLimitMiddleware.getStatistics(),
    };

    return NextResponse.json(analytics);

  } catch (error) {
    console.error('[API] Analytics error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Mock helper functions (would be implemented with actual database calls)
async function extractUserId(req: NextRequest): Promise<string | undefined> {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    // Decode JWT token to get user ID
    return 'user_123'; // Mock implementation
  }
  return undefined;
}

async function extractUserTier(req: NextRequest, userId?: string): Promise<'free' | 'pro' | 'elite' | 'creator' | 'admin'> {
  if (!userId) return 'free';
  // Query database for user tier
  return 'free'; // Mock implementation
}

async function getAccountAge(userId?: string): Promise<number> {
  if (!userId) return 0;
  // Calculate days since account creation
  return 30; // Mock implementation
}

async function createPost(data: any) {
  // Mock post creation
  return {
    id: 'post_123',
    ...data,
    createdAt: new Date().toISOString(),
  };
}

async function processTip(data: any) {
  // Mock tip processing
  return {
    id: 'tip_123',
    ...data,
    createdAt: new Date().toISOString(),
  };
}

async function processBulkFollows(userId: string, userIds: string[]) {
  // Mock bulk follow processing
  return userIds.map(id => ({
    userId: id,
    success: true,
    followedAt: new Date().toISOString(),
  }));
}

// Middleware wrapper for WebSocket connections
class WebSocketRateLimitWrapper {
  static async checkConnection(
    req: NextRequest,
    options: {
      type: 'chat' | 'notifications' | 'live-stream';
      userId: string;
      userTier?: 'free' | 'pro' | 'elite' | 'creator' | 'admin';
    }
  ): Promise<{ allowed: boolean; reason?: string; retryAfter?: number }> {
    return await RateLimitMiddleware.checkWebSocketRateLimit(req, options);
  }
}

export {
  POST,
  POST_TIP,
  POST_BULK_FOLLOW,
  GET_ANALYTICS,
  WebSocketRateLimitWrapper,
};
