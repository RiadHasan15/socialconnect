import { NextRequest } from 'next/server';

/**
 * Comprehensive Abuse Prevention Service
 * Detects and prevents various forms of platform abuse
 */
export class AbusePreventionService {
  private static readonly behaviorPatterns = new Map<string, BehaviorPattern>();
  private static readonly suspiciousIPs = new Map<string, SuspiciousIPData>();
  private static readonly flaggedUsers = new Map<string, FlaggedUserData>();

  /**
   * Abuse detection thresholds and configurations
   */
  private static readonly ABUSE_THRESHOLDS = {
    // Spam detection
    spam: {
      duplicateContentThreshold: 0.85, // 85% similarity threshold
      rapidPostingWindow: 60 * 1000, // 1 minute
      rapidPostingLimit: 5, // 5 posts per minute
      linkSpamLimit: 3, // Max 3 links per post
      mentionSpamLimit: 5, // Max 5 mentions per post
    },

    // Bot detection
    bot: {
      humanBehaviorScore: 0.7, // Minimum score to be considered human
      interactionVariance: 1000, // Minimum variance in interaction timing
      browserFingerprintChanges: 3, // Max fingerprint changes per session
    },

    // Financial abuse
    financial: {
      rapidTransactionWindow: 5 * 60 * 1000, // 5 minutes
      rapidTransactionLimit: 10, // Max 10 financial actions per 5 minutes
      suspiciousAmountThreshold: 1000, // Flag amounts over $1000
      chargebackRiskFactors: 5, // Number of risk factors before flagging
    },

    // Content abuse
    content: {
      reportRatio: 0.3, // Flag content if 30% of viewers report it
      massReportingThreshold: 10, // Flag if same user reports 10+ items
      explicitContentConfidence: 0.8, // AI confidence threshold
    },

    // Social engineering
    socialEngineering: {
      phishingKeywords: [
        'click here', 'limited time', 'act now', 'verify account',
        'suspend', 'urgent', 'confirm identity', 'update payment'
      ],
      suspiciousLinkDomains: [
        'bit.ly', 'tinyurl.com', 't.co', 'short.link'
      ],
      impersonationSimilarity: 0.9, // 90% username similarity threshold
    }
  };

  /**
   * Main abuse detection entry point
   */
  static async detectAbuse(
    req: NextRequest,
    action: AbuseCheckAction,
    options: AbuseCheckOptions = {}
  ): Promise<AbuseDetectionResult> {
    const ip = this.getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const now = Date.now();

    const results: AbuseDetectionResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: [],
      shouldBlock: false,
      metadata: {
        ip,
        userAgent,
        timestamp: now,
        action: action.type,
      }
    };

    // Run all abuse detection checks
    const checks = await Promise.all([
      this.checkSpamBehavior(action, options),
      this.checkBotBehavior(req, action, options),
      this.checkFinancialAbuse(action, options),
      this.checkContentAbuse(action, options),
      this.checkSocialEngineering(action, options),
      this.checkBehaviorPatterns(ip, options.userId, action),
    ]);

    // Aggregate results
    for (const check of checks) {
      if (check.isAbusive) {
        results.isAbusive = true;
        results.patterns.push(...check.patterns);
        results.recommendations.push(...check.recommendations);
        results.confidence = Math.max(results.confidence, check.confidence);
      }
    }

    // Determine if request should be blocked
    results.shouldBlock = results.confidence > 0.8 || 
      results.patterns.some(p => p.severity === 'critical');

    // Update behavior tracking
    await this.updateBehaviorTracking(ip, options.userId, action, results);

    return results;
  }

  /**
   * Check for spam behavior patterns
   */
  private static async checkSpamBehavior(
    action: AbuseCheckAction,
    options: AbuseCheckOptions
  ): Promise<AbuseCheckResult> {
    const result: AbuseCheckResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: []
    };

    if (action.type === 'content_creation' && action.content) {
      const content = action.content;

      // Check for duplicate content
      if (options.userId) {
        const userHistory = await this.getUserContentHistory(options.userId);
        const similarity = await this.calculateContentSimilarity(content, userHistory);
        
        if (similarity > this.ABUSE_THRESHOLDS.spam.duplicateContentThreshold) {
          result.isAbusive = true;
          result.confidence = similarity;
          result.patterns.push({
            type: 'duplicate_content',
            severity: 'high',
            description: 'Content appears to be duplicate or near-duplicate',
            metadata: { similarity }
          });
          result.recommendations.push('Flag for manual review');
        }
      }

      // Check for excessive links
      const linkCount = (content.match(/https?:\/\/[^\s]+/g) || []).length;
      if (linkCount > this.ABUSE_THRESHOLDS.spam.linkSpamLimit) {
        result.isAbusive = true;
        result.confidence = Math.min(1, linkCount / 10);
        result.patterns.push({
          type: 'link_spam',
          severity: 'medium',
          description: 'Excessive number of links detected',
          metadata: { linkCount }
        });
        result.recommendations.push('Remove excessive links or flag as spam');
      }

      // Check for excessive mentions
      const mentionCount = (content.match(/@\w+/g) || []).length;
      if (mentionCount > this.ABUSE_THRESHOLDS.spam.mentionSpamLimit) {
        result.isAbusive = true;
        result.confidence = Math.min(1, mentionCount / 15);
        result.patterns.push({
          type: 'mention_spam',
          severity: 'medium',
          description: 'Excessive number of mentions detected',
          metadata: { mentionCount }
        });
        result.recommendations.push('Limit mentions or flag as spam');
      }

      // Check for rapid posting
      if (options.userId) {
        const recentPosts = await this.getRecentUserPosts(
          options.userId,
          this.ABUSE_THRESHOLDS.spam.rapidPostingWindow
        );
        
        if (recentPosts >= this.ABUSE_THRESHOLDS.spam.rapidPostingLimit) {
          result.isAbusive = true;
          result.confidence = Math.min(1, recentPosts / 10);
          result.patterns.push({
            type: 'rapid_posting',
            severity: 'high',
            description: 'Unusually rapid content creation detected',
            metadata: { postsInWindow: recentPosts }
          });
          result.recommendations.push('Implement posting cooldown');
        }
      }
    }

    return result;
  }

  /**
   * Check for bot behavior patterns
   */
  private static async checkBotBehavior(
    req: NextRequest,
    action: AbuseCheckAction,
    options: AbuseCheckOptions
  ): Promise<AbuseCheckResult> {
    const result: AbuseCheckResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: []
    };

    const userAgent = req.headers.get('user-agent') || 'unknown';
    const acceptLanguage = req.headers.get('accept-language') || 'unknown';
    const acceptEncoding = req.headers.get('accept-encoding') || 'unknown';

    // Check user agent patterns
    const botPatterns = [
      /bot|crawler|spider|scraper/i,
      /python|curl|wget|postman/i,
      /^Mozilla\/4\.0$/,
      /HeadlessChrome/i
    ];

    for (const pattern of botPatterns) {
      if (pattern.test(userAgent)) {
        result.isAbusive = true;
        result.confidence = 0.9;
        result.patterns.push({
          type: 'bot_user_agent',
          severity: 'high',
          description: 'Bot-like user agent detected',
          metadata: { userAgent }
        });
        result.recommendations.push('Block automated traffic');
        break;
      }
    }

    // Check for missing common headers
    const commonHeaders = ['accept', 'accept-language', 'accept-encoding'];
    const missingHeaders = commonHeaders.filter(header => !req.headers.get(header));
    
    if (missingHeaders.length > 1) {
      result.isAbusive = true;
      result.confidence = Math.min(1, missingHeaders.length / 3);
      result.patterns.push({
        type: 'missing_headers',
        severity: 'medium',
        description: 'Missing common browser headers',
        metadata: { missingHeaders }
      });
      result.recommendations.push('Require CAPTCHA verification');
    }

    // Check behavior timing patterns
    if (options.userId) {
      const behaviorScore = await this.calculateHumanBehaviorScore(options.userId);
      if (behaviorScore < this.ABUSE_THRESHOLDS.bot.humanBehaviorScore) {
        result.isAbusive = true;
        result.confidence = 1 - behaviorScore;
        result.patterns.push({
          type: 'non_human_behavior',
          severity: 'high',
          description: 'Behavior patterns suggest automated activity',
          metadata: { behaviorScore }
        });
        result.recommendations.push('Require additional verification');
      }
    }

    return result;
  }

  /**
   * Check for financial abuse patterns
   */
  private static async checkFinancialAbuse(
    action: AbuseCheckAction,
    options: AbuseCheckOptions
  ): Promise<AbuseCheckResult> {
    const result: AbuseCheckResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: []
    };

    if (action.type === 'financial_transaction' && action.amount) {
      const amount = action.amount;

      // Check for suspicious amounts
      if (amount > this.ABUSE_THRESHOLDS.financial.suspiciousAmountThreshold) {
        result.isAbusive = true;
        result.confidence = Math.min(1, amount / 10000);
        result.patterns.push({
          type: 'suspicious_amount',
          severity: 'medium',
          description: 'Large transaction amount detected',
          metadata: { amount }
        });
        result.recommendations.push('Require additional verification for large amounts');
      }

      // Check for rapid transactions
      if (options.userId) {
        const recentTransactions = await this.getRecentTransactions(
          options.userId,
          this.ABUSE_THRESHOLDS.financial.rapidTransactionWindow
        );

        if (recentTransactions >= this.ABUSE_THRESHOLDS.financial.rapidTransactionLimit) {
          result.isAbusive = true;
          result.confidence = Math.min(1, recentTransactions / 20);
          result.patterns.push({
            type: 'rapid_transactions',
            severity: 'high',
            description: 'Unusually rapid financial transactions detected',
            metadata: { transactionsInWindow: recentTransactions }
          });
          result.recommendations.push('Implement transaction cooldown');
        }
      }

      // Check chargeback risk factors
      const riskFactors = await this.assessChargebackRisk(options);
      if (riskFactors >= this.ABUSE_THRESHOLDS.financial.chargebackRiskFactors) {
        result.isAbusive = true;
        result.confidence = Math.min(1, riskFactors / 10);
        result.patterns.push({
          type: 'chargeback_risk',
          severity: 'high',
          description: 'High chargeback risk detected',
          metadata: { riskFactors }
        });
        result.recommendations.push('Hold funds pending verification');
      }
    }

    return result;
  }

  /**
   * Check for content abuse patterns
   */
  private static async checkContentAbuse(
    action: AbuseCheckAction,
    options: AbuseCheckOptions
  ): Promise<AbuseCheckResult> {
    const result: AbuseCheckResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: []
    };

    if (action.type === 'content_creation' && action.content) {
      // Check for explicit content (mock AI analysis)
      const explicitContentScore = await this.analyzeExplicitContent(action.content);
      if (explicitContentScore > this.ABUSE_THRESHOLDS.content.explicitContentConfidence) {
        result.isAbusive = true;
        result.confidence = explicitContentScore;
        result.patterns.push({
          type: 'explicit_content',
          severity: 'critical',
          description: 'Potentially explicit or inappropriate content detected',
          metadata: { score: explicitContentScore }
        });
        result.recommendations.push('Flag for manual review');
      }

      // Check for harassment or toxic language
      const toxicityScore = await this.analyzeToxicity(action.content);
      if (toxicityScore > 0.7) {
        result.isAbusive = true;
        result.confidence = toxicityScore;
        result.patterns.push({
          type: 'toxic_content',
          severity: 'high',
          description: 'Toxic or harassing language detected',
          metadata: { score: toxicityScore }
        });
        result.recommendations.push('Block content and warn user');
      }
    }

    // Check for mass reporting abuse
    if (action.type === 'report_content' && options.userId) {
      const recentReports = await this.getRecentReports(options.userId);
      if (recentReports >= this.ABUSE_THRESHOLDS.content.massReportingThreshold) {
        result.isAbusive = true;
        result.confidence = Math.min(1, recentReports / 50);
        result.patterns.push({
          type: 'mass_reporting',
          severity: 'medium',
          description: 'Excessive reporting activity detected',
          metadata: { recentReports }
        });
        result.recommendations.push('Limit reporting ability');
      }
    }

    return result;
  }

  /**
   * Check for social engineering patterns
   */
  private static async checkSocialEngineering(
    action: AbuseCheckAction,
    options: AbuseCheckOptions
  ): Promise<AbuseCheckResult> {
    const result: AbuseCheckResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: []
    };

    if (action.type === 'content_creation' && action.content) {
      const content = action.content.toLowerCase();

      // Check for phishing keywords
      const phishingKeywords = this.ABUSE_THRESHOLDS.socialEngineering.phishingKeywords;
      const foundKeywords = phishingKeywords.filter(keyword => 
        content.includes(keyword.toLowerCase())
      );

      if (foundKeywords.length > 2) {
        result.isAbusive = true;
        result.confidence = Math.min(1, foundKeywords.length / phishingKeywords.length * 2);
        result.patterns.push({
          type: 'phishing_attempt',
          severity: 'critical',
          description: 'Potential phishing content detected',
          metadata: { foundKeywords }
        });
        result.recommendations.push('Block content immediately');
      }

      // Check for suspicious links
      const links: string[] = action.content.match(/https?:\/\/[^\s]+/g) || [];
      const suspiciousDomains = this.ABUSE_THRESHOLDS.socialEngineering.suspiciousLinkDomains;
      const suspiciousLinks = links.filter(link => 
        suspiciousDomains.some(domain => link.includes(domain))
      );

      if (suspiciousLinks.length > 0) {
        result.isAbusive = true;
        result.confidence = Math.min(1, suspiciousLinks.length / 5);
        result.patterns.push({
          type: 'suspicious_links',
          severity: 'high',
          description: 'Suspicious shortened or redirect links detected',
          metadata: { suspiciousLinks }
        });
        result.recommendations.push('Require link verification');
      }
    }

    // Check for impersonation attempts
    if (action.type === 'profile_update' && options.username) {
      const similarUsers = await this.findSimilarUsernames(options.username);
      const highSimilarity = similarUsers.filter(user => 
        user.similarity > this.ABUSE_THRESHOLDS.socialEngineering.impersonationSimilarity
      );

      if (highSimilarity.length > 0) {
        result.isAbusive = true;
        result.confidence = Math.max(...highSimilarity.map(u => u.similarity));
        result.patterns.push({
          type: 'impersonation_attempt',
          severity: 'high',
          description: 'Potential impersonation of existing user detected',
          metadata: { similarUsers: highSimilarity }
        });
        result.recommendations.push('Require identity verification');
      }
    }

    return result;
  }

  /**
   * Check overall behavior patterns
   */
  private static async checkBehaviorPatterns(
    ip: string,
    userId: string | undefined,
    action: AbuseCheckAction
  ): Promise<AbuseCheckResult> {
    const result: AbuseCheckResult = {
      isAbusive: false,
      confidence: 0,
      patterns: [],
      recommendations: []
    };

    // Update and check IP behavior
    const ipBehavior = this.behaviorPatterns.get(ip) || {
      actions: [],
      trustScore: 0.5,
      riskFactors: 0,
      lastUpdated: Date.now()
    };

    ipBehavior.actions.push({
      type: action.type,
      timestamp: Date.now(),
      success: true
    });

    // Keep only recent actions (last hour)
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    ipBehavior.actions = ipBehavior.actions.filter(a => a.timestamp > oneHourAgo);

    // Calculate behavior metrics
    const actionFrequency = ipBehavior.actions.length;
    const uniqueActionTypes = new Set(ipBehavior.actions.map(a => a.type)).size;
    const timeVariance = this.calculateTimeVariance(ipBehavior.actions);

    // Check for suspicious patterns
    if (actionFrequency > 100) { // More than 100 actions per hour
      result.isAbusive = true;
      result.confidence = Math.min(1, actionFrequency / 200);
      result.patterns.push({
        type: 'excessive_activity',
        severity: 'high',
        description: 'Excessive activity from IP address',
        metadata: { actionFrequency }
      });
      result.recommendations.push('Rate limit IP address');
    }

    if (uniqueActionTypes === 1 && actionFrequency > 20) { // Repeated same action
      result.isAbusive = true;
      result.confidence = Math.min(1, actionFrequency / 50);
      result.patterns.push({
        type: 'repetitive_behavior',
        severity: 'medium',
        description: 'Repetitive behavior pattern detected',
        metadata: { actionType: ipBehavior.actions[0].type, frequency: actionFrequency }
      });
      result.recommendations.push('Require CAPTCHA verification');
    }

    if (timeVariance < 100) { // Very consistent timing
      result.isAbusive = true;
      result.confidence = 0.8;
      result.patterns.push({
        type: 'automated_timing',
        severity: 'high',
        description: 'Suspiciously consistent timing pattern',
        metadata: { variance: timeVariance }
      });
      result.recommendations.push('Block automated traffic');
    }

    this.behaviorPatterns.set(ip, ipBehavior);

    return result;
  }

  /**
   * Update behavior tracking data
   */
  private static async updateBehaviorTracking(
    ip: string,
    userId: string | undefined,
    action: AbuseCheckAction,
    result: AbuseDetectionResult
  ): Promise<void> {
    // Update suspicious IP tracking
    if (result.isAbusive) {
      const suspiciousData = this.suspiciousIPs.get(ip) || {
        violations: 0,
        patterns: [],
        firstSeen: Date.now(),
        lastViolation: Date.now(),
        blocked: false
      };

      suspiciousData.violations++;
      suspiciousData.patterns.push(...result.patterns.map(p => p.type));
      suspiciousData.lastViolation = Date.now();

      if (suspiciousData.violations >= 5) {
        suspiciousData.blocked = true;
      }

      this.suspiciousIPs.set(ip, suspiciousData);
    }

    // Update flagged user tracking
    if (userId && result.isAbusive) {
      const flaggedData = this.flaggedUsers.get(userId) || {
        violations: 0,
        patterns: [],
        trustScore: 0.5,
        riskLevel: 'low',
        lastViolation: Date.now()
      };

      flaggedData.violations++;
      flaggedData.patterns.push(...result.patterns.map(p => p.type));
      flaggedData.lastViolation = Date.now();
      flaggedData.trustScore = Math.max(0, flaggedData.trustScore - 0.1);

      if (flaggedData.violations >= 10) {
        flaggedData.riskLevel = 'critical';
      } else if (flaggedData.violations >= 5) {
        flaggedData.riskLevel = 'high';
      } else if (flaggedData.violations >= 2) {
        flaggedData.riskLevel = 'medium';
      }

      this.flaggedUsers.set(userId, flaggedData);
    }
  }

  /**
   * Helper methods for content analysis (mock implementations)
   */
  private static async getUserContentHistory(userId: string): Promise<string[]> {
    // Mock implementation - would query database
    return [];
  }

  private static async calculateContentSimilarity(content: string, history: string[]): Promise<number> {
    // Mock implementation - would use actual similarity algorithm
    return Math.random() * 0.5; // Random similarity between 0-0.5
  }

  private static async getRecentUserPosts(userId: string, window: number): Promise<number> {
    // Mock implementation - would query database
    return Math.floor(Math.random() * 3);
  }

  private static async calculateHumanBehaviorScore(userId: string): Promise<number> {
    // Mock implementation - would analyze user behavior patterns
    return Math.random() * 0.5 + 0.5; // Random score between 0.5-1.0
  }

  private static async getRecentTransactions(userId: string, window: number): Promise<number> {
    // Mock implementation - would query financial records
    return Math.floor(Math.random() * 5);
  }

  private static async assessChargebackRisk(options: AbuseCheckOptions): Promise<number> {
    // Mock implementation - would assess multiple risk factors
    return Math.floor(Math.random() * 3);
  }

  private static async analyzeExplicitContent(content: string): Promise<number> {
    // Mock implementation - would use AI content moderation
    const explicitWords = ['explicit', 'inappropriate', 'nsfw'];
    const found = explicitWords.some(word => content.toLowerCase().includes(word));
    return found ? 0.9 : Math.random() * 0.3;
  }

  private static async analyzeToxicity(content: string): Promise<number> {
    // Mock implementation - would use toxicity detection API
    const toxicWords = ['hate', 'toxic', 'harassment', 'abuse'];
    const found = toxicWords.some(word => content.toLowerCase().includes(word));
    return found ? 0.8 : Math.random() * 0.4;
  }

  private static async getRecentReports(userId: string): Promise<number> {
    // Mock implementation - would query report history
    return Math.floor(Math.random() * 5);
  }

  private static async findSimilarUsernames(username: string): Promise<Array<{username: string, similarity: number}>> {
    // Mock implementation - would search database for similar usernames
    return [];
  }

  private static calculateTimeVariance(actions: Array<{timestamp: number}>): number {
    if (actions.length < 2) return 1000;
    
    const intervals: number[] = [];
    for (let i = 1; i < actions.length; i++) {
      intervals.push(actions[i].timestamp - actions[i-1].timestamp);
    }
    
    const mean = intervals.reduce((a, b) => a + b) / intervals.length;
    const variance = intervals.reduce((sum, interval) => sum + Math.pow(interval - mean, 2), 0) / intervals.length;
    
    return variance;
  }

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

  /**
   * Get abuse statistics for monitoring
   */
  static getAbuseStatistics(): AbuseStatistics {
    return {
      suspiciousIPs: this.suspiciousIPs.size,
      flaggedUsers: this.flaggedUsers.size,
      behaviorPatterns: this.behaviorPatterns.size,
      blockedIPs: Array.from(this.suspiciousIPs.values()).filter(data => data.blocked).length,
      criticalUsers: Array.from(this.flaggedUsers.values()).filter(data => data.riskLevel === 'critical').length,
    };
  }

  /**
   * Manual management methods
   */
  static flagUser(userId: string, reason: string, riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'medium'): void {
    this.flaggedUsers.set(userId, {
      violations: 1,
      patterns: ['manual_flag'],
      trustScore: 0.3,
      riskLevel,
      lastViolation: Date.now(),
      manualFlag: { reason, timestamp: Date.now() }
    });
  }

  static unflagUser(userId: string): boolean {
    return this.flaggedUsers.delete(userId);
  }

  static blockIP(ip: string, reason: string): void {
    this.suspiciousIPs.set(ip, {
      violations: 10,
      patterns: ['manual_block'],
      firstSeen: Date.now(),
      lastViolation: Date.now(),
      blocked: true,
      manualBlock: { reason, timestamp: Date.now() }
    });
  }

  static unblockIP(ip: string): boolean {
    return this.suspiciousIPs.delete(ip);
  }
}

// Type definitions
interface BehaviorPattern {
  actions: Array<{
    type: string;
    timestamp: number;
    success: boolean;
  }>;
  trustScore: number;
  riskFactors: number;
  lastUpdated: number;
}

interface SuspiciousIPData {
  violations: number;
  patterns: string[];
  firstSeen: number;
  lastViolation: number;
  blocked: boolean;
  manualBlock?: {
    reason: string;
    timestamp: number;
  };
}

interface FlaggedUserData {
  violations: number;
  patterns: string[];
  trustScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  lastViolation: number;
  manualFlag?: {
    reason: string;
    timestamp: number;
  };
}

interface AbuseCheckAction {
  type: 'content_creation' | 'financial_transaction' | 'report_content' | 'profile_update' | 'social_interaction';
  content?: string;
  amount?: number;
  targetId?: string;
  metadata?: any;
}

interface AbuseCheckOptions {
  userId?: string;
  username?: string;
  userTier?: string;
  accountAge?: number;
}

interface AbuseDetectionResult {
  isAbusive: boolean;
  confidence: number;
  patterns: Array<{
    type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    metadata: any;
  }>;
  recommendations: string[];
  shouldBlock: boolean;
  metadata: any;
}

interface AbuseCheckResult {
  isAbusive: boolean;
  confidence: number;
  patterns: Array<{
    type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    metadata: any;
  }>;
  recommendations: string[];
}

interface AbuseStatistics {
  suspiciousIPs: number;
  flaggedUsers: number;
  behaviorPatterns: number;
  blockedIPs: number;
  criticalUsers: number;
}

export default AbusePreventionService;
