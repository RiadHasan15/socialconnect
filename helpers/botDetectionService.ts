import { NextRequest } from 'next/server';

export interface BotBehavior {
  id: string;
  ipAddress: string;
  userAgent: string;
  requestCount: number;
  requestFrequency: number; // requests per minute
  averageResponseTime: number;
  suspiciousPatterns: string[];
  lastSeen: string;
  confidence: number; // 0-100
  isBot: boolean;
  botType?: 'crawler' | 'scraper' | 'spammer' | 'ddos' | 'unknown';
}

export interface BotDetectionRule {
  id: string;
  name: string;
  description: string;
  pattern: RegExp;
  weight: number; // 0-100
  enabled: boolean;
  category: 'user_agent' | 'behavior' | 'frequency' | 'pattern';
}

export interface BotDetectionResult {
  isBot: boolean;
  confidence: number;
  botType?: string;
  reasons: string[];
  action: 'allow' | 'challenge' | 'block' | 'monitor';
}

export class BotDetectionService {
  private static readonly BOT_RULES: BotDetectionRule[] = [
    // User Agent patterns
    {
      id: 'bot_ua_1',
      name: 'Known Bot User Agents',
      description: 'Detects known bot user agents',
      pattern: /bot|crawler|spider|scraper|curl|wget|python|java|php/i,
      weight: 80,
      enabled: true,
      category: 'user_agent'
    },
    {
      id: 'bot_ua_2',
      name: 'Missing User Agent',
      description: 'Detects requests without user agent',
      pattern: /^$/,
      weight: 60,
      enabled: true,
      category: 'user_agent'
    },
    {
      id: 'bot_ua_3',
      name: 'Suspicious User Agent',
      description: 'Detects suspicious user agent patterns',
      pattern: /^[a-z]{1,3}$|^[0-9]+$|^[a-z0-9]{8,}$/i,
      weight: 70,
      enabled: true,
      category: 'user_agent'
    },

    // Behavioral patterns
    {
      id: 'bot_behavior_1',
      name: 'No JavaScript Support',
      description: 'Detects requests without JavaScript capabilities',
      pattern: /no-js|noscript/i,
      weight: 50,
      enabled: true,
      category: 'behavior'
    },
    {
      id: 'bot_behavior_2',
      name: 'Missing Accept Headers',
      description: 'Detects requests missing standard accept headers',
      pattern: /^$/,
      weight: 40,
      enabled: true,
      category: 'behavior'
    },
    {
      id: 'bot_behavior_3',
      name: 'Suspicious Request Pattern',
      description: 'Detects suspicious request patterns',
      pattern: /admin|login|wp-admin|phpmyadmin/i,
      weight: 60,
      enabled: true,
      category: 'behavior'
    }
  ];

  private static readonly BOT_BEHAVIORS = new Map<string, BotBehavior>();
  private static readonly MAX_BEHAVIORS = 10000;

  // Analyze request for bot behavior
  static async analyzeRequest(request: NextRequest): Promise<BotDetectionResult> {
    const ipAddress = this.getClientIP(request);
    const userAgent = request.headers.get('user-agent') || '';
    const url = request.url;
    const method = request.method;
    const timestamp = Date.now();

    // Get or create behavior profile
    let behavior = this.BOT_BEHAVIORS.get(ipAddress);
    if (!behavior) {
      behavior = {
        id: crypto.randomUUID(),
        ipAddress,
        userAgent,
        requestCount: 0,
        requestFrequency: 0,
        averageResponseTime: 0,
        suspiciousPatterns: [],
        lastSeen: new Date().toISOString(),
        confidence: 0,
        isBot: false
      };
      this.BOT_BEHAVIORS.set(ipAddress, behavior);
    }

    // Update behavior profile
    this.updateBehaviorProfile(behavior, request, timestamp);

    // Analyze for bot patterns
    const analysis = this.analyzeBotPatterns(behavior, request);

    // Update behavior with analysis results
    behavior.confidence = analysis.confidence;
    behavior.isBot = analysis.isBot;
    behavior.botType = analysis.botType as 'crawler' | 'scraper' | 'spammer' | 'ddos' | 'unknown' | undefined;
    behavior.lastSeen = new Date().toISOString();

    // Clean up old behaviors
    this.cleanupOldBehaviors();

    return analysis;
  }

  // Update behavior profile with new request data
  private static updateBehaviorProfile(behavior: BotBehavior, request: NextRequest, timestamp: number): void {
    behavior.requestCount++;
    
    // Calculate request frequency (requests per minute)
    const timeDiff = timestamp - new Date(behavior.lastSeen).getTime();
    if (timeDiff > 0) {
      const minutes = timeDiff / (1000 * 60);
      behavior.requestFrequency = behavior.requestCount / Math.max(minutes, 1);
    }

    // Update suspicious patterns
    const newPatterns = this.detectSuspiciousPatterns(request);
    behavior.suspiciousPatterns = [...new Set([...behavior.suspiciousPatterns, ...newPatterns])];
  }

  // Analyze bot patterns
  private static analyzeBotPatterns(behavior: BotBehavior, request: NextRequest): BotDetectionResult {
    let confidence = 0;
    const reasons: string[] = [];
    let botType: string | undefined;

    // Check user agent patterns
    const userAgent = request.headers.get('user-agent') || '';
    for (const rule of this.BOT_RULES) {
      if (!rule.enabled || rule.category !== 'user_agent') continue;

      if (rule.pattern.test(userAgent)) {
        confidence += rule.weight;
        reasons.push(`User agent matches: ${rule.name}`);
        
        if (/bot|crawler|spider/i.test(userAgent)) {
          botType = 'crawler';
        } else if (/scraper|curl|wget/i.test(userAgent)) {
          botType = 'scraper';
        }
      }
    }

    // Check behavioral patterns
    for (const rule of this.BOT_RULES) {
      if (!rule.enabled || rule.category !== 'behavior') continue;

      const requestString = `${request.method} ${request.url} ${userAgent}`;
      if (rule.pattern.test(requestString)) {
        confidence += rule.weight;
        reasons.push(`Behavior matches: ${rule.name}`);
      }
    }

    // Check frequency patterns
    if (behavior.requestFrequency > 60) { // More than 60 requests per minute
      confidence += 80;
      reasons.push('High request frequency detected');
      botType = 'ddos';
    } else if (behavior.requestFrequency > 20) { // More than 20 requests per minute
      confidence += 40;
      reasons.push('Elevated request frequency');
    }

    // Check for missing headers (bot behavior)
    const acceptHeader = request.headers.get('accept');
    const acceptLanguage = request.headers.get('accept-language');
    const acceptEncoding = request.headers.get('accept-encoding');

    if (!acceptHeader || !acceptLanguage || !acceptEncoding) {
      confidence += 30;
      reasons.push('Missing standard browser headers');
    }

    // Check for JavaScript support
    const hasJavaScript = request.headers.get('x-requested-with') === 'XMLHttpRequest' ||
                         request.headers.get('sec-fetch-dest') === 'document';

    if (!hasJavaScript && behavior.requestCount > 5) {
      confidence += 25;
      reasons.push('No JavaScript support detected');
    }

    // Check for suspicious request patterns
    const url = request.url;
    if (url.includes('admin') || url.includes('login') || url.includes('wp-admin')) {
      confidence += 50;
      reasons.push('Suspicious URL pattern');
      botType = 'scraper';
    }

    // Normalize confidence to 0-100
    confidence = Math.min(confidence, 100);

    // Determine action based on confidence
    let action: 'allow' | 'challenge' | 'block' | 'monitor' = 'allow';
    if (confidence >= 80) {
      action = 'block';
    } else if (confidence >= 60) {
      action = 'challenge';
    } else if (confidence >= 40) {
      action = 'monitor';
    }

    return {
      isBot: confidence >= 60,
      confidence,
      botType,
      reasons,
      action
    };
  }

  // Detect suspicious patterns in request
  private static detectSuspiciousPatterns(request: NextRequest): string[] {
    const patterns: string[] = [];
    const url = request.url;
    const userAgent = request.headers.get('user-agent') || '';

    // Check for common bot patterns
    if (userAgent.length < 10) patterns.push('short_user_agent');
    if (userAgent.length > 500) patterns.push('long_user_agent');
    if (!userAgent.includes('Mozilla')) patterns.push('no_mozilla');
    if (userAgent.includes('bot')) patterns.push('contains_bot');
    if (url.includes('robots.txt')) patterns.push('robots_txt');
    if (url.includes('sitemap')) patterns.push('sitemap');
    if (url.includes('favicon.ico')) patterns.push('favicon');

    return patterns;
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           'unknown';
  }

  // Clean up old behavior profiles
  private static cleanupOldBehaviors(): void {
    if (this.BOT_BEHAVIORS.size <= this.MAX_BEHAVIORS) return;

    const now = Date.now();
    const cutoff = now - (24 * 60 * 60 * 1000); // 24 hours

    for (const [ip, behavior] of this.BOT_BEHAVIORS.entries()) {
      const lastSeen = new Date(behavior.lastSeen).getTime();
      if (lastSeen < cutoff) {
        this.BOT_BEHAVIORS.delete(ip);
      }
    }
  }

  // Get bot detection statistics
  static getBotStats(): {
    totalBehaviors: number;
    botCount: number;
    botTypes: Record<string, number>;
    topSuspiciousIPs: Array<{ ip: string; confidence: number; requestCount: number }>;
    recentBots: BotBehavior[];
  } {
    const behaviors = Array.from(this.BOT_BEHAVIORS.values());
    const bots = behaviors.filter(b => b.isBot);
    
    const botTypes: Record<string, number> = {};
    for (const bot of bots) {
      if (bot.botType) {
        botTypes[bot.botType] = (botTypes[bot.botType] || 0) + 1;
      }
    }

    const topSuspiciousIPs = behaviors
      .filter(b => b.confidence > 40)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 10)
      .map(b => ({
        ip: b.ipAddress,
        confidence: b.confidence,
        requestCount: b.requestCount
      }));

    const recentBots = bots
      .sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime())
      .slice(0, 20);

    return {
      totalBehaviors: behaviors.length,
      botCount: bots.length,
      botTypes,
      topSuspiciousIPs,
      recentBots
    };
  }

  // Add custom bot detection rule
  static addCustomRule(rule: Omit<BotDetectionRule, 'id'>): BotDetectionRule {
    const newRule: BotDetectionRule = {
      ...rule,
      id: crypto.randomUUID()
    };

    this.BOT_RULES.push(newRule);
    return newRule;
  }

  // Update bot detection rule
  static updateRule(ruleId: string, updates: Partial<BotDetectionRule>): boolean {
    const ruleIndex = this.BOT_RULES.findIndex(rule => rule.id === ruleId);
    if (ruleIndex === -1) return false;

    this.BOT_RULES[ruleIndex] = { ...this.BOT_RULES[ruleIndex], ...updates };
    return true;
  }

  // Get all bot detection rules
  static getAllRules(): BotDetectionRule[] {
    return [...this.BOT_RULES];
  }

  // Get behavior profile for IP
  static getBehaviorProfile(ipAddress: string): BotBehavior | undefined {
    return this.BOT_BEHAVIORS.get(ipAddress);
  }

  // Get all behavior profiles
  static getAllBehaviors(): BotBehavior[] {
    return Array.from(this.BOT_BEHAVIORS.values());
  }

  // Clear behavior profiles
  static clearBehaviors(): void {
    this.BOT_BEHAVIORS.clear();
  }

  // Create bot detection middleware
  static createBotDetectionMiddleware() {
    return async (request: NextRequest): Promise<{
      allowed: boolean;
      action: string;
      confidence: number;
      botType?: string;
      reasons: string[];
    }> => {
      const result = await this.analyzeRequest(request);

      return {
        allowed: result.action !== 'block',
        action: result.action,
        confidence: result.confidence,
        botType: result.botType,
        reasons: result.reasons
      };
    };
  }
}
