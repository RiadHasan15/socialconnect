import { NextRequest } from 'next/server';

/**
 * Comprehensive Rate Limiting Service
 * Implements multiple types of rate limiting with Redis-like in-memory store
 */
export class RateLimitingService {
  private static readonly stores = new Map<string, Map<string, RateLimitEntry>>();
  private static readonly ipBanList = new Map<string, BanEntry>();
  private static readonly userBanList = new Map<string, BanEntry>();

  /**
   * Rate limit configurations for different endpoints and user tiers
   */
  private static readonly RATE_LIMITS: Record<string, RateLimitConfig | TieredRateLimitConfig> = {
    // Authentication endpoints
    'auth.login': { requests: 5, window: 15 * 60 * 1000, punishment: 'exponential' }, // 5 per 15min
    'auth.register': { requests: 3, window: 60 * 60 * 1000, punishment: 'ban' }, // 3 per hour
    'auth.forgot-password': { requests: 3, window: 60 * 60 * 1000, punishment: 'exponential' },

    // Financial operations
    'financial.tip': { 
      free: { requests: 10, window: 60 * 60 * 1000 }, // 10 per hour for free users
      pro: { requests: 50, window: 60 * 60 * 1000 }, // 50 per hour for pro users
      elite: { requests: 100, window: 60 * 60 * 1000 }, // 100 per hour for elite users
      creator: { requests: 200, window: 60 * 60 * 1000 }, // 200 per hour for creators
    },
    'financial.subscription': { requests: 20, window: 60 * 60 * 1000, punishment: 'exponential' },
    'financial.coin-purchase': { requests: 10, window: 60 * 60 * 1000, punishment: 'exponential' },

    // Content creation
    'content.post': {
      free: { requests: 10, window: 60 * 60 * 1000 }, // 10 posts per hour for free users
      pro: { requests: 30, window: 60 * 60 * 1000 }, // 30 posts per hour for pro users
      elite: { requests: 50, window: 60 * 60 * 1000 }, // 50 posts per hour for elite users
      creator: { requests: 100, window: 60 * 60 * 1000 }, // 100 posts per hour for creators
    },
    'content.comment': { requests: 100, window: 60 * 60 * 1000, punishment: 'exponential' },
    'content.upload': {
      free: { requests: 20, window: 60 * 60 * 1000, maxSize: 100 * 1024 * 1024 }, // 20 uploads, 100MB per hour
      pro: { requests: 100, window: 60 * 60 * 1000, maxSize: 500 * 1024 * 1024 }, // 100 uploads, 500MB per hour
      elite: { requests: 200, window: 60 * 60 * 1000, maxSize: 1024 * 1024 * 1024 }, // 200 uploads, 1GB per hour
      creator: { requests: 500, window: 60 * 60 * 1000, maxSize: 2 * 1024 * 1024 * 1024 }, // 500 uploads, 2GB per hour
    },

    // Messaging
    'messaging.send': { requests: 200, window: 60 * 60 * 1000, punishment: 'exponential' },
    'messaging.bulk': { requests: 10, window: 60 * 60 * 1000, punishment: 'ban' },

    // Search and discovery
    'search.query': { requests: 100, window: 60 * 60 * 1000, punishment: 'exponential' },
    'search.scraping': { requests: 20, window: 60 * 60 * 1000, punishment: 'ban' },

    // API access
    'api.general': { requests: 1000, window: 60 * 60 * 1000, punishment: 'exponential' },
    'api.admin': { requests: 10000, window: 60 * 60 * 1000, punishment: 'none' },

    // Social interactions
    'social.follow': { requests: 50, window: 60 * 60 * 1000, punishment: 'exponential' },
    'social.like': { requests: 500, window: 60 * 60 * 1000, punishment: 'exponential' },
    'social.report': { requests: 10, window: 24 * 60 * 60 * 1000, punishment: 'ban' }, // 10 per day

    // Suspicious activity limits
    'suspicious.rapid-actions': { requests: 5, window: 60 * 1000, punishment: 'ban' }, // 5 per minute
    'suspicious.pattern-detected': { requests: 1, window: 60 * 60 * 1000, punishment: 'ban' }, // 1 per hour
  };

  /**
   * Apply rate limiting to a request
   */
  static async checkRateLimit(
    req: NextRequest,
    endpoint: string,
    options: {
      userId?: string;
      userTier?: 'free' | 'pro' | 'elite' | 'creator' | 'admin';
      customKey?: string;
      fileSize?: number;
    } = {}
  ): Promise<RateLimitResult> {
    const ip = this.getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const now = Date.now();

    // Check if IP is banned
    const ipBan = this.ipBanList.get(ip);
    if (ipBan && (ipBan.permanent || now < ipBan.expiresAt)) {
      return {
        allowed: false,
        reason: 'IP_BANNED',
        retryAfter: ipBan.permanent ? null : Math.ceil((ipBan.expiresAt - now) / 1000),
        banInfo: ipBan,
      };
    }

    // Check if user is banned
    if (options.userId) {
      const userBan = this.userBanList.get(options.userId);
      if (userBan && (userBan.permanent || now < userBan.expiresAt)) {
        return {
          allowed: false,
          reason: 'USER_BANNED',
          retryAfter: userBan.permanent ? null : Math.ceil((userBan.expiresAt - now) / 1000),
          banInfo: userBan,
        };
      }
    }

    // Get rate limit configuration
    const config = this.getRateLimitConfig(endpoint, options.userTier);
    if (!config) {
      return { allowed: true, reason: 'NO_LIMIT' };
    }

    // Create unique identifier for rate limiting
    const identifier = options.customKey || 
      (options.userId ? `user:${options.userId}` : `ip:${ip}`);
    
    const key = `${endpoint}:${identifier}`;

    // Get or create store for this endpoint
    if (!this.stores.has(endpoint)) {
      this.stores.set(endpoint, new Map());
    }
    const store = this.stores.get(endpoint)!;

    // Get existing entry or create new one
    let entry = store.get(key);
    if (!entry || now > entry.resetTime) {
      entry = {
        count: 0,
        totalSize: 0,
        resetTime: now + config.window,
        firstRequest: now,
        violations: 0,
      };
      store.set(key, entry);
    }

    // Check if limit exceeded
    const isOverLimit = entry.count >= config.requests;
    const isOverSize = config.maxSize && options.fileSize && 
      (entry.totalSize + options.fileSize) > config.maxSize;

    if (isOverLimit || isOverSize) {
      entry.violations++;
      
      // Apply punishment based on configuration
      const punishment = await this.applyPunishment(
        ip,
        options.userId,
        endpoint,
        config.punishment || 'none',
        entry.violations,
        { userAgent, endpoint }
      );

      return {
        allowed: false,
        reason: isOverLimit ? 'RATE_LIMIT_EXCEEDED' : 'SIZE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil((entry.resetTime - now) / 1000),
        remaining: Math.max(0, config.requests - entry.count),
        resetTime: entry.resetTime,
        punishment,
      };
    }

    // Allow request and increment counters
    entry.count++;
    if (options.fileSize) {
      entry.totalSize += options.fileSize;
    }

    return {
      allowed: true,
      reason: 'WITHIN_LIMIT',
      remaining: config.requests - entry.count,
      resetTime: entry.resetTime,
    };
  }

  /**
   * Get rate limit configuration based on endpoint and user tier
   */
  private static getRateLimitConfig(
    endpoint: string,
    userTier?: string
  ): RateLimitConfig | null {
    const config = this.RATE_LIMITS[endpoint];
    if (!config) return null;

    // If config has tier-specific limits
    if ('free' in config || 'pro' in config || 'elite' in config || 'creator' in config) {
      const tieredConfig = config as TieredRateLimitConfig;
      const tierConfig = userTier && tieredConfig[userTier as keyof TieredRateLimitConfig];
      return tierConfig || tieredConfig.free || null;
    }

    return config as RateLimitConfig;
  }

  /**
   * Apply punishment for rate limit violations
   */
  private static async applyPunishment(
    ip: string,
    userId: string | undefined,
    endpoint: string,
    punishment: string,
    violations: number,
    metadata: any
  ): Promise<PunishmentInfo | undefined> {
    const now = Date.now();

    switch (punishment) {
      case 'exponential':
        // Exponential backoff: 1min, 5min, 15min, 1hour, 6hours, 24hours
        const delays = [60, 300, 900, 3600, 21600, 86400];
        const delayIndex = Math.min(violations - 1, delays.length - 1);
        const delaySeconds = delays[delayIndex];
        
        return {
          type: 'temporary_slowdown',
          duration: delaySeconds,
          message: `Rate limit exceeded. Try again in ${this.formatDuration(delaySeconds)}.`,
        };

      case 'ban':
        if (violations >= 3) {
          // Temporary ban for repeated violations
          const banDuration = Math.min(violations * 60 * 60, 24 * 60 * 60); // Max 24 hours
          const banExpiry = now + (banDuration * 1000);

          // Ban IP
          this.ipBanList.set(ip, {
            reason: `Repeated rate limit violations on ${endpoint}`,
            expiresAt: banExpiry,
            permanent: false,
            metadata,
          });

          // Ban user if available
          if (userId) {
            this.userBanList.set(userId, {
              reason: `Repeated rate limit violations on ${endpoint}`,
              expiresAt: banExpiry,
              permanent: false,
              metadata,
            });
          }

          return {
            type: 'temporary_ban',
            duration: banDuration,
            message: `Account temporarily banned for ${this.formatDuration(banDuration)} due to repeated violations.`,
          };
        }
        break;

      case 'none':
      default:
        return undefined;
    }
  }

  /**
   * Check for suspicious patterns in user behavior
   */
  static detectSuspiciousPatterns(
    req: NextRequest,
    options: {
      userId?: string;
      endpoint: string;
      action: string;
    }
  ): SuspiciousPattern[] {
    const patterns: SuspiciousPattern[] = [];
    const ip = this.getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';

    // Pattern 1: Rapid sequential requests
    const rapidKey = `rapid:${ip}:${options.endpoint}`;
    const rapidStore = this.stores.get('rapid') || new Map();
    this.stores.set('rapid', rapidStore);

    const rapidEntry = rapidStore.get(rapidKey);
    const now = Date.now();
    
    if (!rapidEntry || now > rapidEntry.resetTime) {
      rapidStore.set(rapidKey, { 
        count: 1, 
        resetTime: now + 60000, // 1 minute window
        firstRequest: now,
        totalSize: 0, 
        violations: 0 
      });
    } else {
      rapidEntry.count++;
      if (rapidEntry.count > 20) { // More than 20 requests per minute
        patterns.push({
          type: 'rapid_requests',
          severity: 'high',
          description: 'Unusually rapid API requests detected',
          metadata: { requestsPerMinute: rapidEntry.count },
        });
      }
    }

    // Pattern 2: Suspicious user agent
    const suspiciousAgents = [
      'bot', 'crawler', 'spider', 'scraper', 'automated', 'script',
      'python', 'curl', 'wget', 'postman'
    ];
    
    if (suspiciousAgents.some(agent => userAgent.toLowerCase().includes(agent))) {
      patterns.push({
        type: 'suspicious_user_agent',
        severity: 'medium',
        description: 'Potentially automated traffic detected',
        metadata: { userAgent },
      });
    }

    // Pattern 3: Unusual request timing (too consistent)
    if (options.userId) {
      const timingKey = `timing:${options.userId}`;
      const timingStore = this.stores.get('timing') || new Map();
      this.stores.set('timing', timingStore);

      let timingData = timingStore.get(timingKey) as TimingData;
      if (!timingData) {
        timingData = { intervals: [], lastRequest: now };
        timingStore.set(timingKey, timingData);
      } else {
        const interval = now - timingData.lastRequest;
        timingData.intervals.push(interval);
        timingData.lastRequest = now;

        // Keep only last 10 intervals
        if (timingData.intervals.length > 10) {
          timingData.intervals = timingData.intervals.slice(-10);
        }

        // Check for suspiciously consistent timing
        if (timingData.intervals.length >= 5) {
          const avgInterval = timingData.intervals.reduce((a, b) => a + b) / timingData.intervals.length;
          const variance = timingData.intervals.reduce((sum, interval) => 
            sum + Math.pow(interval - avgInterval, 2), 0) / timingData.intervals.length;
          
          if (variance < 1000) { // Very low variance suggests automation
            patterns.push({
              type: 'consistent_timing',
              severity: 'high',
              description: 'Suspiciously consistent request timing detected',
              metadata: { variance, avgInterval },
            });
          }
        }
      }
    }

    return patterns;
  }

  /**
   * Implement progressive rate limiting for new accounts
   */
  static getProgressiveLimit(
    endpoint: string,
    accountAge: number, // in days
    userTier: string = 'free'
  ): RateLimitConfig | null {
    const baseConfig = this.getRateLimitConfig(endpoint, userTier);
    if (!baseConfig) return null;

    // New accounts (< 7 days) get stricter limits
    if (accountAge < 1) {
      // First day: 25% of normal limit
      return {
        ...baseConfig,
        requests: Math.floor(baseConfig.requests * 0.25),
      };
    } else if (accountAge < 3) {
      // First 3 days: 50% of normal limit
      return {
        ...baseConfig,
        requests: Math.floor(baseConfig.requests * 0.5),
      };
    } else if (accountAge < 7) {
      // First week: 75% of normal limit
      return {
        ...baseConfig,
        requests: Math.floor(baseConfig.requests * 0.75),
      };
    }

    // Accounts older than 7 days get full limits
    return baseConfig;
  }

  /**
   * Manual ban management
   */
  static banIP(
    ip: string,
    reason: string,
    duration?: number,
    permanent: boolean = false
  ): void {
    this.ipBanList.set(ip, {
      reason,
      expiresAt: permanent ? 0 : Date.now() + (duration! * 1000),
      permanent,
      metadata: { manual: true, timestamp: Date.now() },
    });
  }

  static banUser(
    userId: string,
    reason: string,
    duration?: number,
    permanent: boolean = false
  ): void {
    this.userBanList.set(userId, {
      reason,
      expiresAt: permanent ? 0 : Date.now() + (duration! * 1000),
      permanent,
      metadata: { manual: true, timestamp: Date.now() },
    });
  }

  static unbanIP(ip: string): boolean {
    return this.ipBanList.delete(ip);
  }

  static unbanUser(userId: string): boolean {
    return this.userBanList.delete(userId);
  }

  /**
   * Get statistics for monitoring
   */
  static getStatistics(): RateLimitStatistics {
    const stats: RateLimitStatistics = {
      totalRequests: 0,
      blockedRequests: 0,
      activeStores: this.stores.size,
      bannedIPs: this.ipBanList.size,
      bannedUsers: this.userBanList.size,
      endpointStats: {},
    };

    for (const [endpoint, store] of this.stores.entries()) {
      let totalRequests = 0;
      let activeUsers = 0;

      for (const entry of store.values()) {
        totalRequests += entry.count;
        if (entry.count > 0) activeUsers++;
      }

      stats.endpointStats[endpoint] = {
        totalRequests,
        activeUsers,
        storeSize: store.size,
      };
    }

    return stats;
  }

  /**
   * Cleanup expired entries (should be called periodically)
   */
  static cleanup(): void {
    const now = Date.now();

    // Clean up rate limit stores
    for (const store of this.stores.values()) {
      for (const [key, entry] of store.entries()) {
        if (now > entry.resetTime) {
          store.delete(key);
        }
      }
    }

    // Clean up expired bans
    for (const [ip, ban] of this.ipBanList.entries()) {
      if (!ban.permanent && now > ban.expiresAt) {
        this.ipBanList.delete(ip);
      }
    }

    for (const [userId, ban] of this.userBanList.entries()) {
      if (!ban.permanent && now > ban.expiresAt) {
        this.userBanList.delete(userId);
      }
    }
  }

  /**
   * Helper methods
   */
  private static getClientIP(req: NextRequest): string {
    const xForwardedFor = req.headers.get('x-forwarded-for');
    const cfConnectingIP = req.headers.get('cf-connecting-ip');
    const xRealIP = req.headers.get('x-real-ip');
    
    return (
      xForwardedFor?.split(',')[0]?.trim() ||
      cfConnectingIP ||
      xRealIP ||
      'unknown'
    );
  }

  private static formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds} seconds`;
    if (seconds < 3600) return `${Math.ceil(seconds / 60)} minutes`;
    if (seconds < 86400) return `${Math.ceil(seconds / 3600)} hours`;
    return `${Math.ceil(seconds / 86400)} days`;
  }
}

// Type definitions
interface RateLimitEntry {
  count: number;
  totalSize: number;
  resetTime: number;
  firstRequest: number;
  violations: number;
}

interface RateLimitConfig {
  requests: number;
  window: number;
  maxSize?: number;
  punishment?: 'none' | 'exponential' | 'ban';
}

interface TieredRateLimitConfig {
  free?: RateLimitConfig;
  pro?: RateLimitConfig;
  elite?: RateLimitConfig;
  creator?: RateLimitConfig;
  admin?: RateLimitConfig;
}

interface BanEntry {
  reason: string;
  expiresAt: number;
  permanent: boolean;
  metadata: any;
}

interface RateLimitResult {
  allowed: boolean;
  reason: string;
  retryAfter?: number | null;
  remaining?: number;
  resetTime?: number;
  banInfo?: BanEntry;
  punishment?: PunishmentInfo;
}

interface PunishmentInfo {
  type: 'temporary_slowdown' | 'temporary_ban' | 'permanent_ban';
  duration: number;
  message: string;
}

interface SuspiciousPattern {
  type: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  metadata: any;
}

interface TimingData {
  intervals: number[];
  lastRequest: number;
}

interface RateLimitStatistics {
  totalRequests: number;
  blockedRequests: number;
  activeStores: number;
  bannedIPs: number;
  bannedUsers: number;
  endpointStats: Record<string, {
    totalRequests: number;
    activeUsers: number;
    storeSize: number;
  }>;
}

export default RateLimitingService;
