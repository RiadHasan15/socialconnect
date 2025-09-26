import { NextRequest } from 'next/server';

/**
 * API Usage Tracking Service
 * Tracks API usage patterns, endpoint performance, and generates analytics
 */
export class APIUsageTrackingService {
  private static readonly usageData = new Map<string, EndpointUsage>();
  private static readonly userUsageData = new Map<string, UserUsage>();
  private static readonly performanceMetrics = new Map<string, PerformanceMetric[]>();

  /**
   * Track API request
   */
  static trackRequest(
    req: NextRequest,
    options: {
      endpoint: string;
      userId?: string;
      userTier?: 'free' | 'pro' | 'elite' | 'creator' | 'admin';
      responseTime?: number;
      statusCode?: number;
      rateLimited?: boolean;
      blocked?: boolean;
      fileSize?: number;
    }
  ): void {
    const now = Date.now();
    const endpoint = options.endpoint;
    const ip = this.getClientIP(req);

    // Track endpoint usage
    this.trackEndpointUsage({
      endpoint,
      timestamp: now,
      ip,
      userId: options.userId,
      userTier: options.userTier,
      responseTime: options.responseTime,
      statusCode: options.statusCode,
      rateLimited: options.rateLimited || false,
      blocked: options.blocked || false,
      fileSize: options.fileSize,
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    // Track user usage if available
    if (options.userId) {
      this.trackUserUsage({
        userId: options.userId,
        endpoint,
        timestamp: now,
        userTier: options.userTier,
        responseTime: options.responseTime,
        statusCode: options.statusCode,
        rateLimited: options.rateLimited || false,
        blocked: options.blocked || false,
        fileSize: options.fileSize,
      });
    }

    // Track performance metrics
    if (options.responseTime !== undefined) {
      this.trackPerformanceMetric({
        endpoint,
        responseTime: options.responseTime,
        timestamp: now,
        statusCode: options.statusCode,
      });
    }
  }

  /**
   * Track endpoint usage patterns
   */
  private static trackEndpointUsage(data: EndpointUsageData): void {
    const key = data.endpoint;
    let usage = this.usageData.get(key);

    if (!usage) {
      usage = {
        endpoint: data.endpoint,
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        rateLimitedRequests: 0,
        blockedRequests: 0,
        uniqueUsers: new Set(),
        uniqueIPs: new Set(),
        totalResponseTime: 0,
        totalDataTransfer: 0,
        firstRequest: data.timestamp,
        lastRequest: data.timestamp,
        hourlyStats: new Map(),
        statusCodeStats: new Map(),
        userTierStats: new Map(),
        topUserAgents: new Map(),
      };
      this.usageData.set(key, usage);
    }

    // Update basic stats
    usage.totalRequests++;
    usage.lastRequest = data.timestamp;

    if (data.statusCode && data.statusCode >= 200 && data.statusCode < 400) {
      usage.successfulRequests++;
    } else {
      usage.failedRequests++;
    }

    if (data.rateLimited) usage.rateLimitedRequests++;
    if (data.blocked) usage.blockedRequests++;

    // Track unique users and IPs
    if (data.userId) usage.uniqueUsers.add(data.userId);
    usage.uniqueIPs.add(data.ip);

    // Track response time
    if (data.responseTime) {
      usage.totalResponseTime += data.responseTime;
    }

    // Track data transfer
    if (data.fileSize) {
      usage.totalDataTransfer += data.fileSize;
    }

    // Track hourly stats
    const hour = new Date(data.timestamp).getHours();
    const hourlyCount = usage.hourlyStats.get(hour) || 0;
    usage.hourlyStats.set(hour, hourlyCount + 1);

    // Track status codes
    if (data.statusCode) {
      const statusCount = usage.statusCodeStats.get(data.statusCode) || 0;
      usage.statusCodeStats.set(data.statusCode, statusCount + 1);
    }

    // Track user tiers
    if (data.userTier) {
      const tierCount = usage.userTierStats.get(data.userTier) || 0;
      usage.userTierStats.set(data.userTier, tierCount + 1);
    }

    // Track user agents
    const userAgent = data.userAgent.substring(0, 100); // Limit length
    const agentCount = usage.topUserAgents.get(userAgent) || 0;
    usage.topUserAgents.set(userAgent, agentCount + 1);
  }

  /**
   * Track individual user usage
   */
  private static trackUserUsage(data: UserUsageData): void {
    const key = data.userId;
    let usage = this.userUsageData.get(key);

    if (!usage) {
      usage = {
        userId: data.userId,
        userTier: data.userTier,
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        rateLimitedRequests: 0,
        blockedRequests: 0,
        totalResponseTime: 0,
        totalDataTransfer: 0,
        firstRequest: data.timestamp,
        lastRequest: data.timestamp,
        endpointUsage: new Map(),
        dailyUsage: new Map(),
      };
      this.userUsageData.set(key, usage);
    }

    // Update basic stats
    usage.totalRequests++;
    usage.lastRequest = data.timestamp;
    usage.userTier = data.userTier; // Update in case it changed

    if (data.statusCode && data.statusCode >= 200 && data.statusCode < 400) {
      usage.successfulRequests++;
    } else {
      usage.failedRequests++;
    }

    if (data.rateLimited) usage.rateLimitedRequests++;
    if (data.blocked) usage.blockedRequests++;

    // Track response time
    if (data.responseTime) {
      usage.totalResponseTime += data.responseTime;
    }

    // Track data transfer
    if (data.fileSize) {
      usage.totalDataTransfer += data.fileSize;
    }

    // Track endpoint usage
    const endpointCount = usage.endpointUsage.get(data.endpoint) || 0;
    usage.endpointUsage.set(data.endpoint, endpointCount + 1);

    // Track daily usage
    const day = new Date(data.timestamp).toISOString().split('T')[0];
    const dailyCount = usage.dailyUsage.get(day) || 0;
    usage.dailyUsage.set(day, dailyCount + 1);
  }

  /**
   * Track performance metrics
   */
  private static trackPerformanceMetric(data: PerformanceMetricData): void {
    const key = data.endpoint;
    let metrics = this.performanceMetrics.get(key);

    if (!metrics) {
      metrics = [];
      this.performanceMetrics.set(key, metrics);
    }

    metrics.push({
      timestamp: data.timestamp,
      responseTime: data.responseTime,
      statusCode: data.statusCode,
    });

    // Keep only last 1000 metrics per endpoint to prevent memory issues
    if (metrics.length > 1000) {
      metrics.splice(0, metrics.length - 1000);
    }
  }

  /**
   * Get endpoint analytics
   */
  static getEndpointAnalytics(
    endpoint?: string,
    timeRange?: { start: number; end: number }
  ): EndpointAnalytics[] {
    const results: EndpointAnalytics[] = [];

    for (const [endpointKey, usage] of this.usageData.entries()) {
      if (endpoint && endpointKey !== endpoint) continue;

      // Apply time range filter if specified
      if (timeRange) {
        if (usage.lastRequest < timeRange.start || usage.firstRequest > timeRange.end) {
          continue;
        }
      }

      const metrics = this.performanceMetrics.get(endpointKey) || [];
      const recentMetrics = timeRange
        ? metrics.filter(m => m.timestamp >= timeRange.start && m.timestamp <= timeRange.end)
        : metrics;

      // Calculate performance statistics
      const responseTimes = recentMetrics.map(m => m.responseTime);
      const avgResponseTime = responseTimes.length > 0
        ? responseTimes.reduce((a, b) => a + b) / responseTimes.length
        : 0;

      const sortedTimes = responseTimes.sort((a, b) => a - b);
      const p95ResponseTime = sortedTimes.length > 0
        ? sortedTimes[Math.floor(sortedTimes.length * 0.95)]
        : 0;

      // Calculate success rate
      const successRate = usage.totalRequests > 0
        ? (usage.successfulRequests / usage.totalRequests) * 100
        : 0;

      // Calculate rate limit percentage
      const rateLimitPercentage = usage.totalRequests > 0
        ? (usage.rateLimitedRequests / usage.totalRequests) * 100
        : 0;

      // Get most active hour
      let mostActiveHour = 0;
      let maxHourlyRequests = 0;
      for (const [hour, count] of usage.hourlyStats.entries()) {
        if (count > maxHourlyRequests) {
          maxHourlyRequests = count;
          mostActiveHour = hour;
        }
      }

      // Get top user agents
      const topUserAgents = Array.from(usage.topUserAgents.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([agent, count]) => ({ userAgent: agent, count }));

      results.push({
        endpoint: endpointKey,
        totalRequests: usage.totalRequests,
        successfulRequests: usage.successfulRequests,
        failedRequests: usage.failedRequests,
        rateLimitedRequests: usage.rateLimitedRequests,
        blockedRequests: usage.blockedRequests,
        uniqueUsers: usage.uniqueUsers.size,
        uniqueIPs: usage.uniqueIPs.size,
        successRate,
        rateLimitPercentage,
        avgResponseTime,
        p95ResponseTime,
        totalDataTransfer: usage.totalDataTransfer,
        mostActiveHour,
        maxHourlyRequests,
        statusCodeDistribution: Object.fromEntries(usage.statusCodeStats.entries()),
        userTierDistribution: Object.fromEntries(usage.userTierStats.entries()),
        topUserAgents,
        firstRequest: usage.firstRequest,
        lastRequest: usage.lastRequest,
      });
    }

    return results.sort((a, b) => b.totalRequests - a.totalRequests);
  }

  /**
   * Get user analytics
   */
  static getUserAnalytics(
    userId?: string,
    timeRange?: { start: number; end: number }
  ): UserAnalytics[] {
    const results: UserAnalytics[] = [];

    for (const [userKey, usage] of this.userUsageData.entries()) {
      if (userId && userKey !== userId) continue;

      // Apply time range filter if specified
      if (timeRange) {
        if (usage.lastRequest < timeRange.start || usage.firstRequest > timeRange.end) {
          continue;
        }
      }

      // Calculate average response time
      const avgResponseTime = usage.totalRequests > 0
        ? usage.totalResponseTime / usage.totalRequests
        : 0;

      // Calculate success rate
      const successRate = usage.totalRequests > 0
        ? (usage.successfulRequests / usage.totalRequests) * 100
        : 0;

      // Get most used endpoints
      const topEndpoints = Array.from(usage.endpointUsage.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([endpoint, count]) => ({ endpoint, count }));

      // Get recent daily usage
      const recentDailyUsage = Array.from(usage.dailyUsage.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 30)
        .map(([date, count]) => ({ date, count }));

      results.push({
        userId: userKey,
        userTier: usage.userTier,
        totalRequests: usage.totalRequests,
        successfulRequests: usage.successfulRequests,
        failedRequests: usage.failedRequests,
        rateLimitedRequests: usage.rateLimitedRequests,
        blockedRequests: usage.blockedRequests,
        successRate,
        avgResponseTime,
        totalDataTransfer: usage.totalDataTransfer,
        topEndpoints,
        recentDailyUsage,
        firstRequest: usage.firstRequest,
        lastRequest: usage.lastRequest,
      });
    }

    return results.sort((a, b) => b.totalRequests - a.totalRequests);
  }

  /**
   * Get system-wide statistics
   */
  static getSystemStatistics(): SystemStatistics {
    let totalRequests = 0;
    let totalSuccessful = 0;
    let totalFailed = 0;
    let totalRateLimited = 0;
    let totalBlocked = 0;
    let totalDataTransfer = 0;
    let totalUniqueUsers = new Set<string>();
    let totalUniqueIPs = new Set<string>();

    // Aggregate endpoint stats
    for (const usage of this.usageData.values()) {
      totalRequests += usage.totalRequests;
      totalSuccessful += usage.successfulRequests;
      totalFailed += usage.failedRequests;
      totalRateLimited += usage.rateLimitedRequests;
      totalBlocked += usage.blockedRequests;
      totalDataTransfer += usage.totalDataTransfer;

      // Merge unique users and IPs
      for (const userId of usage.uniqueUsers) {
        totalUniqueUsers.add(userId);
      }
      for (const ip of usage.uniqueIPs) {
        totalUniqueIPs.add(ip);
      }
    }

    // Calculate success rate
    const successRate = totalRequests > 0 ? (totalSuccessful / totalRequests) * 100 : 0;
    const rateLimitRate = totalRequests > 0 ? (totalRateLimited / totalRequests) * 100 : 0;
    const blockRate = totalRequests > 0 ? (totalBlocked / totalRequests) * 100 : 0;

    // Get top endpoints by request count
    const topEndpoints = Array.from(this.usageData.entries())
      .sort((a, b) => b[1].totalRequests - a[1].totalRequests)
      .slice(0, 10)
      .map(([endpoint, usage]) => ({
        endpoint,
        requests: usage.totalRequests,
        successRate: usage.totalRequests > 0 ? (usage.successfulRequests / usage.totalRequests) * 100 : 0,
      }));

    // Get user tier distribution
    const userTierDistribution: Record<string, number> = {};
    for (const usage of this.userUsageData.values()) {
      const tier = usage.userTier || 'unknown';
      userTierDistribution[tier] = (userTierDistribution[tier] || 0) + 1;
    }

    return {
      totalRequests,
      totalSuccessful,
      totalFailed,
      totalRateLimited,
      totalBlocked,
      successRate,
      rateLimitRate,
      blockRate,
      totalUniqueUsers: totalUniqueUsers.size,
      totalUniqueIPs: totalUniqueIPs.size,
      totalDataTransfer,
      topEndpoints,
      userTierDistribution,
      activeEndpoints: this.usageData.size,
      trackedUsers: this.userUsageData.size,
      timestamp: Date.now(),
    };
  }

  /**
   * Get rate limiting effectiveness metrics
   */
  static getRateLimitingEffectiveness(): RateLimitingEffectiveness {
    let totalAttempts = 0;
    let blockedAttempts = 0;
    let rateLimitedAttempts = 0;
    let falsePositives = 0; // This would need to be tracked based on appeals/reviews

    const endpointEffectiveness: Record<string, EndpointEffectiveness> = {};

    for (const [endpoint, usage] of this.usageData.entries()) {
      totalAttempts += usage.totalRequests;
      blockedAttempts += usage.blockedRequests;
      rateLimitedAttempts += usage.rateLimitedRequests;

      const blockRate = usage.totalRequests > 0 ? (usage.blockedRequests / usage.totalRequests) * 100 : 0;
      const rateLimitRate = usage.totalRequests > 0 ? (usage.rateLimitedRequests / usage.totalRequests) * 100 : 0;
      const effectivenessScore = this.calculateEffectivenessScore(usage);

      endpointEffectiveness[endpoint] = {
        totalRequests: usage.totalRequests,
        blockedRequests: usage.blockedRequests,
        rateLimitedRequests: usage.rateLimitedRequests,
        blockRate,
        rateLimitRate,
        effectivenessScore,
      };
    }

    const overallBlockRate = totalAttempts > 0 ? (blockedAttempts / totalAttempts) * 100 : 0;
    const overallRateLimitRate = totalAttempts > 0 ? (rateLimitedAttempts / totalAttempts) * 100 : 0;
    const falsePositiveRate = blockedAttempts > 0 ? (falsePositives / blockedAttempts) * 100 : 0;

    return {
      totalAttempts,
      blockedAttempts,
      rateLimitedAttempts,
      overallBlockRate,
      overallRateLimitRate,
      falsePositiveRate,
      endpointEffectiveness,
      timestamp: Date.now(),
    };
  }

  /**
   * Calculate endpoint effectiveness score
   */
  private static calculateEffectivenessScore(usage: EndpointUsage): number {
    // Simple scoring based on success rate and abuse prevention
    const successRate = usage.totalRequests > 0 ? usage.successfulRequests / usage.totalRequests : 0;
    const abusePreventionRate = usage.totalRequests > 0 
      ? (usage.blockedRequests + usage.rateLimitedRequests) / usage.totalRequests 
      : 0;

    // Effectiveness score: balance between allowing legitimate traffic and blocking abuse
    // Higher success rate is good, some abuse prevention is good, too much blocking is bad
    const baseScore = successRate * 0.7;
    const abuseScore = Math.min(abusePreventionRate * 0.3, 0.3); // Cap at 30%
    
    return Math.min(1, baseScore + abuseScore);
  }

  /**
   * Cleanup old data
   */
  static cleanup(retentionDays: number = 30): void {
    const cutoffTime = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);

    // Clean up endpoint usage data
    for (const [endpoint, usage] of this.usageData.entries()) {
      if (usage.lastRequest < cutoffTime) {
        this.usageData.delete(endpoint);
      }
    }

    // Clean up user usage data
    for (const [userId, usage] of this.userUsageData.entries()) {
      if (usage.lastRequest < cutoffTime) {
        this.userUsageData.delete(userId);
      }
    }

    // Clean up performance metrics
    for (const [endpoint, metrics] of this.performanceMetrics.entries()) {
      const filteredMetrics = metrics.filter(m => m.timestamp >= cutoffTime);
      if (filteredMetrics.length === 0) {
        this.performanceMetrics.delete(endpoint);
      } else {
        this.performanceMetrics.set(endpoint, filteredMetrics);
      }
    }
  }

  /**
   * Helper method to get client IP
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
}

// Type definitions
interface EndpointUsageData {
  endpoint: string;
  timestamp: number;
  ip: string;
  userId?: string;
  userTier?: string;
  responseTime?: number;
  statusCode?: number;
  rateLimited: boolean;
  blocked: boolean;
  fileSize?: number;
  userAgent: string;
}

interface UserUsageData {
  userId: string;
  endpoint: string;
  timestamp: number;
  userTier?: string;
  responseTime?: number;
  statusCode?: number;
  rateLimited: boolean;
  blocked: boolean;
  fileSize?: number;
}

interface PerformanceMetricData {
  endpoint: string;
  responseTime: number;
  timestamp: number;
  statusCode?: number;
}

interface EndpointUsage {
  endpoint: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  blockedRequests: number;
  uniqueUsers: Set<string>;
  uniqueIPs: Set<string>;
  totalResponseTime: number;
  totalDataTransfer: number;
  firstRequest: number;
  lastRequest: number;
  hourlyStats: Map<number, number>;
  statusCodeStats: Map<number, number>;
  userTierStats: Map<string, number>;
  topUserAgents: Map<string, number>;
}

interface UserUsage {
  userId: string;
  userTier?: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  blockedRequests: number;
  totalResponseTime: number;
  totalDataTransfer: number;
  firstRequest: number;
  lastRequest: number;
  endpointUsage: Map<string, number>;
  dailyUsage: Map<string, number>;
}

interface PerformanceMetric {
  timestamp: number;
  responseTime: number;
  statusCode?: number;
}

interface EndpointAnalytics {
  endpoint: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  blockedRequests: number;
  uniqueUsers: number;
  uniqueIPs: number;
  successRate: number;
  rateLimitPercentage: number;
  avgResponseTime: number;
  p95ResponseTime: number;
  totalDataTransfer: number;
  mostActiveHour: number;
  maxHourlyRequests: number;
  statusCodeDistribution: Record<number, number>;
  userTierDistribution: Record<string, number>;
  topUserAgents: Array<{ userAgent: string; count: number }>;
  firstRequest: number;
  lastRequest: number;
}

interface UserAnalytics {
  userId: string;
  userTier?: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  blockedRequests: number;
  successRate: number;
  avgResponseTime: number;
  totalDataTransfer: number;
  topEndpoints: Array<{ endpoint: string; count: number }>;
  recentDailyUsage: Array<{ date: string; count: number }>;
  firstRequest: number;
  lastRequest: number;
}

interface SystemStatistics {
  totalRequests: number;
  totalSuccessful: number;
  totalFailed: number;
  totalRateLimited: number;
  totalBlocked: number;
  successRate: number;
  rateLimitRate: number;
  blockRate: number;
  totalUniqueUsers: number;
  totalUniqueIPs: number;
  totalDataTransfer: number;
  topEndpoints: Array<{ endpoint: string; requests: number; successRate: number }>;
  userTierDistribution: Record<string, number>;
  activeEndpoints: number;
  trackedUsers: number;
  timestamp: number;
}

interface RateLimitingEffectiveness {
  totalAttempts: number;
  blockedAttempts: number;
  rateLimitedAttempts: number;
  overallBlockRate: number;
  overallRateLimitRate: number;
  falsePositiveRate: number;
  endpointEffectiveness: Record<string, EndpointEffectiveness>;
  timestamp: number;
}

interface EndpointEffectiveness {
  totalRequests: number;
  blockedRequests: number;
  rateLimitedRequests: number;
  blockRate: number;
  rateLimitRate: number;
  effectivenessScore: number;
}

export default APIUsageTrackingService;
