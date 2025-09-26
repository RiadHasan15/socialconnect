import { NextRequest } from 'next/server';

export interface UserBehavior {
  id: string;
  userId?: string;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  deviceFingerprint: string;
  requestCount: number;
  requestFrequency: number; // requests per minute
  averageResponseTime: number;
  errorRate: number;
  suspiciousPatterns: string[];
  riskScore: number; // 0-100
  behaviorProfile: BehaviorProfile;
  lastSeen: string;
  firstSeen: string;
  isBot: boolean;
  isSuspicious: boolean;
  isBlocked: boolean;
}

export interface BehaviorProfile {
  navigationPattern: 'normal' | 'random' | 'systematic' | 'aggressive';
  requestTiming: 'normal' | 'rapid' | 'burst' | 'slow';
  userAgentConsistency: 'consistent' | 'varying' | 'suspicious';
  errorHandling: 'normal' | 'ignoring' | 'exploiting';
  sessionDuration: 'short' | 'medium' | 'long' | 'extended';
  requestSize: 'small' | 'medium' | 'large' | 'excessive';
  referrerPattern: 'direct' | 'search' | 'social' | 'suspicious';
  timePattern: 'business' | 'off_hours' | 'irregular' | 'continuous';
}

export interface BehavioralRule {
  id: string;
  name: string;
  description: string;
  pattern: string;
  weight: number; // 0-100
  enabled: boolean;
  category: 'frequency' | 'pattern' | 'timing' | 'content' | 'session';
  threshold: number;
  action: 'monitor' | 'challenge' | 'block' | 'alert';
}

export interface BehavioralAnalysisResult {
  riskScore: number;
  isSuspicious: boolean;
  isBot: boolean;
  behaviorProfile: BehaviorProfile;
  matchedRules: string[];
  recommendations: string[];
  action: 'allow' | 'challenge' | 'block' | 'monitor';
  confidence: number;
}

export class BehavioralAnalysisService {
  private static readonly BEHAVIORAL_RULES: BehavioralRule[] = [
    // Frequency rules
    {
      id: 'high_frequency',
      name: 'High Request Frequency',
      description: 'Detects unusually high request frequency',
      pattern: 'frequency',
      weight: 70,
      enabled: true,
      category: 'frequency',
      threshold: 60, // requests per minute
      action: 'challenge'
    },
    {
      id: 'burst_requests',
      name: 'Burst Request Pattern',
      description: 'Detects burst request patterns',
      pattern: 'burst',
      weight: 60,
      enabled: true,
      category: 'frequency',
      threshold: 20, // requests in 10 seconds
      action: 'monitor'
    },

    // Pattern rules
    {
      id: 'systematic_scanning',
      name: 'Systematic Scanning',
      description: 'Detects systematic scanning behavior',
      pattern: 'scanning',
      weight: 80,
      enabled: true,
      category: 'pattern',
      threshold: 10, // sequential requests
      action: 'block'
    },
    {
      id: 'random_navigation',
      name: 'Random Navigation',
      description: 'Detects random navigation patterns',
      pattern: 'random',
      weight: 40,
      enabled: true,
      category: 'pattern',
      threshold: 5, // random requests
      action: 'monitor'
    },

    // Timing rules
    {
      id: 'rapid_requests',
      name: 'Rapid Request Timing',
      description: 'Detects rapid request timing',
      pattern: 'timing',
      weight: 50,
      enabled: true,
      category: 'timing',
      threshold: 100, // milliseconds between requests
      action: 'challenge'
    },
    {
      id: 'off_hours_activity',
      name: 'Off-Hours Activity',
      description: 'Detects unusual off-hours activity',
      pattern: 'off_hours',
      weight: 30,
      enabled: true,
      category: 'timing',
      threshold: 2, // hours outside business hours
      action: 'monitor'
    },

    // Content rules
    {
      id: 'suspicious_parameters',
      name: 'Suspicious Parameters',
      description: 'Detects suspicious request parameters',
      pattern: 'parameters',
      weight: 60,
      enabled: true,
      category: 'content',
      threshold: 3, // suspicious parameters
      action: 'challenge'
    },
    {
      id: 'large_requests',
      name: 'Large Request Size',
      description: 'Detects unusually large requests',
      pattern: 'size',
      weight: 40,
      enabled: true,
      category: 'content',
      threshold: 1024 * 1024, // 1MB
      action: 'monitor'
    },

    // Session rules
    {
      id: 'long_session',
      name: 'Long Session Duration',
      description: 'Detects unusually long sessions',
      pattern: 'session',
      weight: 30,
      enabled: true,
      category: 'session',
      threshold: 24 * 60 * 60 * 1000, // 24 hours
      action: 'monitor'
    },
    {
      id: 'multiple_sessions',
      name: 'Multiple Concurrent Sessions',
      description: 'Detects multiple concurrent sessions',
      pattern: 'concurrent',
      weight: 50,
      enabled: true,
      category: 'session',
      threshold: 5, // concurrent sessions
      action: 'challenge'
    }
  ];

  private static readonly USER_BEHAVIORS = new Map<string, UserBehavior>();
  private static readonly MAX_BEHAVIORS = 10000;

  // Analyze user behavior
  static async analyzeBehavior(request: NextRequest, userId?: string): Promise<BehavioralAnalysisResult> {
    const sessionId = this.getSessionId(request);
    const ipAddress = this.getClientIP(request);
    const userAgent = request.headers.get('user-agent') || '';
    const deviceFingerprint = this.generateDeviceFingerprint(request);
    
    // Get or create behavior profile
    let behavior = this.USER_BEHAVIORS.get(sessionId);
    if (!behavior) {
      behavior = {
        id: crypto.randomUUID(),
        userId,
        sessionId,
        ipAddress,
        userAgent,
        deviceFingerprint,
        requestCount: 0,
        requestFrequency: 0,
        averageResponseTime: 0,
        errorRate: 0,
        suspiciousPatterns: [],
        riskScore: 0,
        behaviorProfile: this.createDefaultBehaviorProfile(),
        lastSeen: new Date().toISOString(),
        firstSeen: new Date().toISOString(),
        isBot: false,
        isSuspicious: false,
        isBlocked: false
      };
      this.USER_BEHAVIORS.set(sessionId, behavior);
    }

    // Update behavior profile
    this.updateBehaviorProfile(behavior, request);

    // Analyze behavior patterns
    const analysis = this.analyzeBehaviorPatterns(behavior, request);

    // Update behavior with analysis results
    behavior.riskScore = analysis.riskScore;
    behavior.isSuspicious = analysis.isSuspicious;
    behavior.isBot = analysis.isBot;
    behavior.behaviorProfile = analysis.behaviorProfile;
    behavior.lastSeen = new Date().toISOString();

    // Clean up old behaviors
    this.cleanupOldBehaviors();

    return analysis;
  }

  // Update behavior profile with new request data
  private static updateBehaviorProfile(behavior: UserBehavior, request: NextRequest): void {
    behavior.requestCount++;
    
    // Calculate request frequency
    const timeDiff = Date.now() - new Date(behavior.lastSeen).getTime();
    if (timeDiff > 0) {
      const minutes = timeDiff / (1000 * 60);
      behavior.requestFrequency = behavior.requestCount / Math.max(minutes, 1);
    }

    // Update suspicious patterns
    const newPatterns = this.detectSuspiciousPatterns(request);
    behavior.suspiciousPatterns = [...new Set([...behavior.suspiciousPatterns, ...newPatterns])];

    // Update behavior profile
    behavior.behaviorProfile = this.updateBehaviorProfileData(behavior, request);
  }

  // Analyze behavior patterns
  private static analyzeBehaviorPatterns(behavior: UserBehavior, request: NextRequest): BehavioralAnalysisResult {
    let riskScore = 0;
    const matchedRules: string[] = [];
    const recommendations: string[] = [];

    // Check against behavioral rules
    for (const rule of this.BEHAVIORAL_RULES) {
      if (!rule.enabled) continue;

      const matches = this.checkBehavioralRule(behavior, request, rule);
      if (matches) {
        riskScore += rule.weight;
        matchedRules.push(rule.name);
        
        // Add recommendations based on rule
        switch (rule.action) {
          case 'challenge':
            recommendations.push(`Challenge user due to: ${rule.name}`);
            break;
          case 'block':
            recommendations.push(`Block user due to: ${rule.name}`);
            break;
          case 'monitor':
            recommendations.push(`Monitor user due to: ${rule.name}`);
            break;
          case 'alert':
            recommendations.push(`Alert security team due to: ${rule.name}`);
            break;
        }
      }
    }

    // Analyze behavior profile
    const profileAnalysis = this.analyzeBehaviorProfile(behavior.behaviorProfile);
    riskScore += profileAnalysis.riskContribution;
    matchedRules.push(...profileAnalysis.matchedPatterns);

    // Normalize risk score
    riskScore = Math.min(riskScore, 100);

    // Determine if suspicious or bot
    const isSuspicious = riskScore >= 40;
    const isBot = riskScore >= 70 || this.detectBotBehavior(behavior);

    // Determine action
    let action: 'allow' | 'challenge' | 'block' | 'monitor' = 'allow';
    if (riskScore >= 80) {
      action = 'block';
    } else if (riskScore >= 60) {
      action = 'challenge';
    } else if (riskScore >= 40) {
      action = 'monitor';
    }

    return {
      riskScore,
      isSuspicious,
      isBot,
      behaviorProfile: behavior.behaviorProfile,
      matchedRules,
      recommendations,
      action,
      confidence: Math.min(riskScore, 100)
    };
  }

  // Check behavioral rule
  private static checkBehavioralRule(behavior: UserBehavior, request: NextRequest, rule: BehavioralRule): boolean {
    switch (rule.pattern) {
      case 'frequency':
        return behavior.requestFrequency > rule.threshold;
      
      case 'burst':
        // Check for burst pattern (multiple requests in short time)
        const recentRequests = this.getRecentRequests(behavior.sessionId, 10000); // 10 seconds
        return recentRequests.length > rule.threshold;
      
      case 'scanning':
        // Check for systematic scanning
        return this.detectScanningPattern(behavior);
      
      case 'random':
        // Check for random navigation
        return this.detectRandomNavigation(behavior);
      
      case 'timing':
        // Check request timing
        return this.detectRapidTiming(behavior);
      
      case 'off_hours':
        // Check for off-hours activity
        return this.detectOffHoursActivity();
      
      case 'parameters':
        // Check for suspicious parameters
        return this.detectSuspiciousParameters(request);
      
      case 'size':
        // Check request size
        return this.detectLargeRequest(request);
      
      case 'session':
        // Check session duration
        const sessionDuration = Date.now() - new Date(behavior.firstSeen).getTime();
        return sessionDuration > rule.threshold;
      
      case 'concurrent':
        // Check for concurrent sessions
        return this.detectConcurrentSessions(behavior.ipAddress);
      
      default:
        return false;
    }
  }

  // Analyze behavior profile
  private static analyzeBehaviorProfile(profile: BehaviorProfile): {
    riskContribution: number;
    matchedPatterns: string[];
  } {
    let riskContribution = 0;
    const matchedPatterns: string[] = [];

    // Navigation pattern analysis
    if (profile.navigationPattern === 'aggressive') {
      riskContribution += 30;
      matchedPatterns.push('Aggressive Navigation');
    } else if (profile.navigationPattern === 'systematic') {
      riskContribution += 40;
      matchedPatterns.push('Systematic Navigation');
    }

    // Request timing analysis
    if (profile.requestTiming === 'rapid') {
      riskContribution += 25;
      matchedPatterns.push('Rapid Request Timing');
    } else if (profile.requestTiming === 'burst') {
      riskContribution += 35;
      matchedPatterns.push('Burst Request Pattern');
    }

    // User agent consistency
    if (profile.userAgentConsistency === 'suspicious') {
      riskContribution += 20;
      matchedPatterns.push('Suspicious User Agent');
    }

    // Error handling
    if (profile.errorHandling === 'exploiting') {
      riskContribution += 50;
      matchedPatterns.push('Error Exploitation');
    }

    // Time pattern
    if (profile.timePattern === 'continuous') {
      riskContribution += 15;
      matchedPatterns.push('Continuous Activity');
    }

    return { riskContribution, matchedPatterns };
  }

  // Detect bot behavior
  private static detectBotBehavior(behavior: UserBehavior): boolean {
    // Check for bot indicators
    const botIndicators = [
      behavior.requestFrequency > 100, // Very high frequency
      behavior.behaviorProfile.navigationPattern === 'systematic',
      behavior.behaviorProfile.requestTiming === 'rapid',
      behavior.behaviorProfile.userAgentConsistency === 'suspicious',
      behavior.suspiciousPatterns.length > 5
    ];

    return botIndicators.filter(Boolean).length >= 3;
  }

  // Detect suspicious patterns
  private static detectSuspiciousPatterns(request: NextRequest): string[] {
    const patterns: string[] = [];
    const url = request.url;
    const userAgent = request.headers.get('user-agent') || '';

    // Check for common bot patterns
    if (userAgent.length < 10) patterns.push('short_user_agent');
    if (userAgent.length > 500) patterns.push('long_user_agent');
    if (!userAgent.includes('Mozilla')) patterns.push('no_mozilla');
    if (userAgent.includes('bot')) patterns.push('contains_bot');
    if (url.includes('admin')) patterns.push('admin_access');
    if (url.includes('login')) patterns.push('login_access');
    if (url.includes('api')) patterns.push('api_access');

    return patterns;
  }

  // Update behavior profile data
  private static updateBehaviorProfileData(behavior: UserBehavior, request: NextRequest): BehaviorProfile {
    const profile = { ...behavior.behaviorProfile };

    // Update navigation pattern
    profile.navigationPattern = this.analyzeNavigationPattern(behavior);

    // Update request timing
    profile.requestTiming = this.analyzeRequestTiming(behavior);

    // Update user agent consistency
    profile.userAgentConsistency = this.analyzeUserAgentConsistency(behavior);

    // Update error handling
    profile.errorHandling = this.analyzeErrorHandling(behavior);

    // Update session duration
    profile.sessionDuration = this.analyzeSessionDuration(behavior);

    // Update request size
    profile.requestSize = this.analyzeRequestSize(request);

    // Update referrer pattern
    profile.referrerPattern = this.analyzeReferrerPattern(request);

    // Update time pattern
    profile.timePattern = this.analyzeTimePattern();

    return profile;
  }

  // Analyze navigation pattern
  private static analyzeNavigationPattern(behavior: UserBehavior): 'normal' | 'random' | 'systematic' | 'aggressive' {
    if (behavior.requestFrequency > 60) return 'aggressive';
    if (behavior.suspiciousPatterns.includes('admin_access')) return 'systematic';
    if (behavior.requestCount > 50 && behavior.requestFrequency < 5) return 'random';
    return 'normal';
  }

  // Analyze request timing
  private static analyzeRequestTiming(behavior: UserBehavior): 'normal' | 'rapid' | 'burst' | 'slow' {
    if (behavior.requestFrequency > 30) return 'rapid';
    if (behavior.requestFrequency > 10) return 'burst';
    if (behavior.requestFrequency < 1) return 'slow';
    return 'normal';
  }

  // Analyze user agent consistency
  private static analyzeUserAgentConsistency(behavior: UserBehavior): 'consistent' | 'varying' | 'suspicious' {
    if (behavior.suspiciousPatterns.includes('contains_bot')) return 'suspicious';
    if (behavior.suspiciousPatterns.includes('no_mozilla')) return 'suspicious';
    return 'consistent';
  }

  // Analyze error handling
  private static analyzeErrorHandling(behavior: UserBehavior): 'normal' | 'ignoring' | 'exploiting' {
    if (behavior.errorRate > 0.5) return 'exploiting';
    if (behavior.errorRate > 0.2) return 'ignoring';
    return 'normal';
  }

  // Analyze session duration
  private static analyzeSessionDuration(behavior: UserBehavior): 'short' | 'medium' | 'long' | 'extended' {
    const duration = Date.now() - new Date(behavior.firstSeen).getTime();
    const hours = duration / (1000 * 60 * 60);
    
    if (hours > 24) return 'extended';
    if (hours > 8) return 'long';
    if (hours > 1) return 'medium';
    return 'short';
  }

  // Analyze request size
  private static analyzeRequestSize(request: NextRequest): 'small' | 'medium' | 'large' | 'excessive' {
    const contentLength = request.headers.get('content-length');
    if (!contentLength) return 'small';
    
    const size = parseInt(contentLength);
    if (size > 10 * 1024 * 1024) return 'excessive'; // 10MB
    if (size > 1024 * 1024) return 'large'; // 1MB
    if (size > 1024) return 'medium'; // 1KB
    return 'small';
  }

  // Analyze referrer pattern
  private static analyzeReferrerPattern(request: NextRequest): 'direct' | 'search' | 'social' | 'suspicious' {
    const referrer = request.headers.get('referer');
    if (!referrer) return 'direct';
    
    if (referrer.includes('google') || referrer.includes('bing')) return 'search';
    if (referrer.includes('facebook') || referrer.includes('twitter')) return 'social';
    if (referrer.includes('admin') || referrer.includes('login')) return 'suspicious';
    return 'direct';
  }

  // Analyze time pattern
  private static analyzeTimePattern(): 'business' | 'off_hours' | 'irregular' | 'continuous' {
    const hour = new Date().getHours();
    
    if (hour >= 9 && hour <= 17) return 'business';
    if (hour >= 22 || hour <= 6) return 'off_hours';
    return 'irregular';
  }

  // Helper methods for rule checking
  private static getRecentRequests(sessionId: string, timeWindow: number): any[] {
    // In a real implementation, this would query a database
    // For now, return empty array
    return [];
  }

  private static detectScanningPattern(behavior: UserBehavior): boolean {
    // Check for systematic scanning patterns
    return behavior.suspiciousPatterns.includes('admin_access') && 
           behavior.requestCount > 10;
  }

  private static detectRandomNavigation(behavior: UserBehavior): boolean {
    // Check for random navigation patterns
    return behavior.requestCount > 20 && 
           behavior.requestFrequency < 2;
  }

  private static detectRapidTiming(behavior: UserBehavior): boolean {
    // Check for rapid request timing
    return behavior.requestFrequency > 50;
  }

  private static detectOffHoursActivity(): boolean {
    const hour = new Date().getHours();
    return hour < 6 || hour > 22;
  }

  private static detectSuspiciousParameters(request: NextRequest): boolean {
    const url = new URL(request.url);
    const params = url.searchParams;
    
    // Check for suspicious parameters
    const suspiciousParams = ['admin', 'login', 'password', 'token', 'key'];
    return suspiciousParams.some(param => params.has(param));
  }

  private static detectLargeRequest(request: NextRequest): boolean {
    const contentLength = request.headers.get('content-length');
    if (!contentLength) return false;
    
    return parseInt(contentLength) > 1024 * 1024; // 1MB
  }

  private static detectConcurrentSessions(ipAddress: string): boolean {
    const sessions = Array.from(this.USER_BEHAVIORS.values())
      .filter(b => b.ipAddress === ipAddress);
    
    return sessions.length > 5;
  }

  // Create default behavior profile
  private static createDefaultBehaviorProfile(): BehaviorProfile {
    return {
      navigationPattern: 'normal',
      requestTiming: 'normal',
      userAgentConsistency: 'consistent',
      errorHandling: 'normal',
      sessionDuration: 'short',
      requestSize: 'small',
      referrerPattern: 'direct',
      timePattern: 'business'
    };
  }

  // Get session ID
  private static getSessionId(request: NextRequest): string {
    return request.headers.get('x-session-id') || 
           request.cookies.get('session-id')?.value ||
           crypto.randomUUID();
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           request.ip ||
           'unknown';
  }

  // Generate device fingerprint
  private static generateDeviceFingerprint(request: NextRequest): string {
    const userAgent = request.headers.get('user-agent') || '';
    const acceptLanguage = request.headers.get('accept-language') || '';
    const acceptEncoding = request.headers.get('accept-encoding') || '';
    
    const fingerprint = `${userAgent}:${acceptLanguage}:${acceptEncoding}`;
    return btoa(fingerprint).substring(0, 32);
  }

  // Clean up old behaviors
  private static cleanupOldBehaviors(): void {
    if (this.USER_BEHAVIORS.size <= this.MAX_BEHAVIORS) return;

    const now = Date.now();
    const cutoff = now - (24 * 60 * 60 * 1000); // 24 hours

    for (const [sessionId, behavior] of this.USER_BEHAVIORS.entries()) {
      const lastSeen = new Date(behavior.lastSeen).getTime();
      if (lastSeen < cutoff) {
        this.USER_BEHAVIORS.delete(sessionId);
      }
    }
  }

  // Get behavioral analysis statistics
  static getBehavioralStats(): {
    totalBehaviors: number;
    suspiciousBehaviors: number;
    botBehaviors: number;
    blockedBehaviors: number;
    riskScoreDistribution: Record<string, number>;
    topSuspiciousPatterns: Array<{ pattern: string; count: number }>;
    recentSuspiciousBehaviors: UserBehavior[];
  } {
    const behaviors = Array.from(this.USER_BEHAVIORS.values());
    const suspicious = behaviors.filter(b => b.isSuspicious);
    const bots = behaviors.filter(b => b.isBot);
    const blocked = behaviors.filter(b => b.isBlocked);

    const riskScoreDistribution: Record<string, number> = {
      'low': 0,
      'medium': 0,
      'high': 0,
      'critical': 0
    };

    for (const behavior of behaviors) {
      if (behavior.riskScore < 25) riskScoreDistribution.low++;
      else if (behavior.riskScore < 50) riskScoreDistribution.medium++;
      else if (behavior.riskScore < 75) riskScoreDistribution.high++;
      else riskScoreDistribution.critical++;
    }

    const patternCounts: Record<string, number> = {};
    for (const behavior of behaviors) {
      for (const pattern of behavior.suspiciousPatterns) {
        patternCounts[pattern] = (patternCounts[pattern] || 0) + 1;
      }
    }

    const topSuspiciousPatterns = Object.entries(patternCounts)
      .map(([pattern, count]) => ({ pattern, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const recentSuspiciousBehaviors = suspicious
      .sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime())
      .slice(0, 20);

    return {
      totalBehaviors: behaviors.length,
      suspiciousBehaviors: suspicious.length,
      botBehaviors: bots.length,
      blockedBehaviors: blocked.length,
      riskScoreDistribution,
      topSuspiciousPatterns,
      recentSuspiciousBehaviors
    };
  }

  // Add custom behavioral rule
  static addCustomRule(rule: Omit<BehavioralRule, 'id'>): BehavioralRule {
    const newRule: BehavioralRule = {
      ...rule,
      id: crypto.randomUUID()
    };

    this.BEHAVIORAL_RULES.push(newRule);
    return newRule;
  }

  // Update behavioral rule
  static updateRule(ruleId: string, updates: Partial<BehavioralRule>): boolean {
    const ruleIndex = this.BEHAVIORAL_RULES.findIndex(rule => rule.id === ruleId);
    if (ruleIndex === -1) return false;

    this.BEHAVIORAL_RULES[ruleIndex] = { ...this.BEHAVIORAL_RULES[ruleIndex], ...updates };
    return true;
  }

  // Get all behavioral rules
  static getAllRules(): BehavioralRule[] {
    return [...this.BEHAVIORAL_RULES];
  }

  // Get behavior profile for session
  static getBehaviorProfile(sessionId: string): UserBehavior | undefined {
    return this.USER_BEHAVIORS.get(sessionId);
  }

  // Get all behavior profiles
  static getAllBehaviors(): UserBehavior[] {
    return Array.from(this.USER_BEHAVIORS.values());
  }

  // Clear behavior profiles
  static clearBehaviors(): void {
    this.USER_BEHAVIORS.clear();
  }

  // Create behavioral analysis middleware
  static createBehavioralAnalysisMiddleware() {
    return async (request: NextRequest): Promise<{
      allowed: boolean;
      action: string;
      riskScore: number;
      isSuspicious: boolean;
      isBot: boolean;
      confidence: number;
    }> => {
      const result = await this.analyzeBehavior(request);

      return {
        allowed: result.action !== 'block',
        action: result.action,
        riskScore: result.riskScore,
        isSuspicious: result.isSuspicious,
        isBot: result.isBot,
        confidence: result.confidence
      };
    };
  }
}
