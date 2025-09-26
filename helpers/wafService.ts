import { NextRequest, NextResponse } from 'next/server';

export interface WAFRule {
  id: string;
  name: string;
  description: string;
  pattern: RegExp;
  action: 'block' | 'challenge' | 'log' | 'rate_limit';
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  category: 'sql_injection' | 'xss' | 'path_traversal' | 'rce' | 'lfi' | 'rfi' | 'custom';
}

export interface WAFIncident {
  id: string;
  ruleId: string;
  ruleName: string;
  ipAddress: string;
  userAgent: string;
  requestPath: string;
  requestMethod: string;
  matchedPattern: string;
  severity: string;
  action: string;
  timestamp: string;
  blocked: boolean;
}

export class WAFService {
  private static readonly WAF_RULES: WAFRule[] = [
    // SQL Injection patterns
    {
      id: 'sql_injection_1',
      name: 'SQL Injection - Union Select',
      description: 'Detects UNION SELECT SQL injection attempts',
      pattern: /union\s+select/i,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'sql_injection'
    },
    {
      id: 'sql_injection_2',
      name: 'SQL Injection - Drop Table',
      description: 'Detects DROP TABLE SQL injection attempts',
      pattern: /drop\s+table/i,
      action: 'block',
      severity: 'critical',
      enabled: true,
      category: 'sql_injection'
    },
    {
      id: 'sql_injection_3',
      name: 'SQL Injection - OR 1=1',
      description: 'Detects OR 1=1 SQL injection attempts',
      pattern: /or\s+1\s*=\s*1/i,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'sql_injection'
    },

    // XSS patterns
    {
      id: 'xss_1',
      name: 'XSS - Script Tag',
      description: 'Detects script tag XSS attempts',
      pattern: /<script[^>]*>/i,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'xss'
    },
    {
      id: 'xss_2',
      name: 'XSS - JavaScript Protocol',
      description: 'Detects javascript: protocol XSS attempts',
      pattern: /javascript:/i,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'xss'
    },
    {
      id: 'xss_3',
      name: 'XSS - Event Handlers',
      description: 'Detects event handler XSS attempts',
      pattern: /on\w+\s*=/i,
      action: 'block',
      severity: 'medium',
      enabled: true,
      category: 'xss'
    },

    // Path Traversal patterns
    {
      id: 'path_traversal_1',
      name: 'Path Traversal - Directory Traversal',
      description: 'Detects directory traversal attempts',
      pattern: /\.\.\//g,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'path_traversal'
    },
    {
      id: 'path_traversal_2',
      name: 'Path Traversal - Windows Style',
      description: 'Detects Windows-style path traversal',
      pattern: /\.\.\\/g,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'path_traversal'
    },

    // Remote Code Execution patterns
    {
      id: 'rce_1',
      name: 'RCE - Command Injection',
      description: 'Detects command injection attempts',
      pattern: /[;&|`$()]/,
      action: 'block',
      severity: 'critical',
      enabled: true,
      category: 'rce'
    },
    {
      id: 'rce_2',
      name: 'RCE - PHP Code Injection',
      description: 'Detects PHP code injection attempts',
      pattern: /<\?php/i,
      action: 'block',
      severity: 'critical',
      enabled: true,
      category: 'rce'
    },

    // Local File Inclusion patterns
    {
      id: 'lfi_1',
      name: 'LFI - File Inclusion',
      description: 'Detects local file inclusion attempts',
      pattern: /\/etc\/passwd/i,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'lfi'
    },
    {
      id: 'lfi_2',
      name: 'LFI - Windows File Inclusion',
      description: 'Detects Windows file inclusion attempts',
      pattern: /boot\.ini/i,
      action: 'block',
      severity: 'high',
      enabled: true,
      category: 'lfi'
    },

    // Remote File Inclusion patterns
    {
      id: 'rfi_1',
      name: 'RFI - Remote File Inclusion',
      description: 'Detects remote file inclusion attempts',
      pattern: /http[s]?:\/\/[^\/]+\//i,
      action: 'challenge',
      severity: 'medium',
      enabled: true,
      category: 'rfi'
    }
  ];

  private static readonly INCIDENT_LOG: WAFIncident[] = [];
  private static readonly MAX_LOG_SIZE = 10000;

  // Process request through WAF
  static async processRequest(request: NextRequest): Promise<{
    allowed: boolean;
    action: string;
    incident?: WAFIncident;
    challenge?: string;
  }> {
    const url = request.url;
    const method = request.method;
    const userAgent = request.headers.get('user-agent') || '';
    const ipAddress = this.getClientIP(request);
    
    // Get request body for POST requests
    let requestBody = '';
    if (method === 'POST' || method === 'PUT') {
      try {
        const body = await request.clone().text();
        requestBody = body;
      } catch (error) {
        // Ignore body parsing errors
      }
    }

    // Combine URL and body for analysis
    const fullRequest = `${url} ${requestBody}`;

    // Check against all enabled rules
    for (const rule of this.WAF_RULES) {
      if (!rule.enabled) continue;

      const match = fullRequest.match(rule.pattern);
      if (match) {
        const incident: WAFIncident = {
          id: crypto.randomUUID(),
          ruleId: rule.id,
          ruleName: rule.name,
          ipAddress,
          userAgent,
          requestPath: new URL(url).pathname,
          requestMethod: method,
          matchedPattern: match[0],
          severity: rule.severity,
          action: rule.action,
          timestamp: new Date().toISOString(),
          blocked: rule.action === 'block'
        };

        // Log the incident
        this.logIncident(incident);

        // Take action based on rule
        switch (rule.action) {
          case 'block':
            return {
              allowed: false,
              action: 'blocked',
              incident
            };
          
          case 'challenge':
            return {
              allowed: true,
              action: 'challenge',
              incident,
              challenge: this.generateChallenge()
            };
          
          case 'rate_limit':
            const rateLimited = await this.checkRateLimit(ipAddress, rule.id);
            if (rateLimited) {
              return {
                allowed: false,
                action: 'rate_limited',
                incident
              };
            }
            break;
          
          case 'log':
            // Just log, continue processing
            break;
        }
      }
    }

    return { allowed: true, action: 'allowed' };
  }

  // Generate CAPTCHA challenge
  private static generateChallenge(): string {
    const challenges = [
      'What is 2 + 2?',
      'What color is the sky?',
      'What is the capital of France?',
      'How many days in a week?',
      'What comes after Monday?'
    ];
    
    return challenges[Math.floor(Math.random() * challenges.length)];
  }

  // Check rate limiting
  private static async checkRateLimit(ipAddress: string, ruleId: string): Promise<boolean> {
    const key = `${ipAddress}:${ruleId}`;
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    const maxRequests = 10;

    // In a real implementation, this would use Redis or similar
    // For now, we'll use a simple in-memory approach
    const requests = this.getRateLimitRequests(key);
    const recentRequests = requests.filter(time => now - time < windowMs);

    if (recentRequests.length >= maxRequests) {
      return true; // Rate limited
    }

    // Add current request
    recentRequests.push(now);
    this.setRateLimitRequests(key, recentRequests);

    return false;
  }

  // Simple in-memory rate limiting (replace with Redis in production)
  private static rateLimitStore = new Map<string, number[]>();

  private static getRateLimitRequests(key: string): number[] {
    return this.rateLimitStore.get(key) || [];
  }

  private static setRateLimitRequests(key: string, requests: number[]): void {
    this.rateLimitStore.set(key, requests);
  }

  // Log WAF incident
  private static logIncident(incident: WAFIncident): void {
    this.INCIDENT_LOG.push(incident);
    
    // Keep only recent incidents
    if (this.INCIDENT_LOG.length > this.MAX_LOG_SIZE) {
      this.INCIDENT_LOG.splice(0, this.INCIDENT_LOG.length - this.MAX_LOG_SIZE);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('WAF Incident:', incident);
    }

    // In production, send to security monitoring service
    if (process.env.NODE_ENV === 'production') {
      this.sendSecurityAlert(incident);
    }
  }

  // Send security alert
  private static sendSecurityAlert(incident: WAFIncident): void {
    // In a real implementation, this would send alerts to security team
    console.warn('WAF SECURITY ALERT:', {
      rule: incident.ruleName,
      severity: incident.severity,
      ip: incident.ipAddress,
      path: incident.requestPath,
      timestamp: incident.timestamp
    });
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           request.ip ||
           'unknown';
  }

  // Get WAF statistics
  static getWAFStats(): {
    totalIncidents: number;
    incidentsBySeverity: Record<string, number>;
    incidentsByAction: Record<string, number>;
    topRules: Array<{ ruleName: string; count: number }>;
    recentIncidents: WAFIncident[];
  } {
    const incidentsBySeverity: Record<string, number> = {};
    const incidentsByAction: Record<string, number> = {};
    const ruleCounts: Record<string, number> = {};

    for (const incident of this.INCIDENT_LOG) {
      incidentsBySeverity[incident.severity] = (incidentsBySeverity[incident.severity] || 0) + 1;
      incidentsByAction[incident.action] = (incidentsByAction[incident.action] || 0) + 1;
      ruleCounts[incident.ruleName] = (ruleCounts[incident.ruleName] || 0) + 1;
    }

    const topRules = Object.entries(ruleCounts)
      .map(([ruleName, count]) => ({ ruleName, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const recentIncidents = this.INCIDENT_LOG
      .slice(-20)
      .reverse();

    return {
      totalIncidents: this.INCIDENT_LOG.length,
      incidentsBySeverity,
      incidentsByAction,
      topRules,
      recentIncidents
    };
  }

  // Add custom WAF rule
  static addCustomRule(rule: Omit<WAFRule, 'id'>): WAFRule {
    const newRule: WAFRule = {
      ...rule,
      id: crypto.randomUUID()
    };

    this.WAF_RULES.push(newRule);
    return newRule;
  }

  // Update WAF rule
  static updateRule(ruleId: string, updates: Partial<WAFRule>): boolean {
    const ruleIndex = this.WAF_RULES.findIndex(rule => rule.id === ruleId);
    if (ruleIndex === -1) return false;

    this.WAF_RULES[ruleIndex] = { ...this.WAF_RULES[ruleIndex], ...updates };
    return true;
  }

  // Get all WAF rules
  static getAllRules(): WAFRule[] {
    return [...this.WAF_RULES];
  }

  // Get WAF incidents
  static getIncidents(limit: number = 100): WAFIncident[] {
    return this.INCIDENT_LOG
      .slice(-limit)
      .reverse();
  }

  // Clear incident log
  static clearIncidentLog(): void {
    this.INCIDENT_LOG.length = 0;
  }

  // Create WAF middleware for Next.js
  static createWAFMiddleware() {
    return async (request: NextRequest): Promise<NextResponse | null> => {
      const result = await this.processRequest(request);

      if (!result.allowed) {
        if (result.action === 'blocked') {
          return new NextResponse('Access Denied', { 
            status: 403,
            headers: {
              'X-WAF-Action': 'blocked',
              'X-WAF-Rule': result.incident?.ruleName || 'unknown'
            }
          });
        } else if (result.action === 'rate_limited') {
          return new NextResponse('Rate Limited', { 
            status: 429,
            headers: {
              'X-WAF-Action': 'rate_limited',
              'Retry-After': '60'
            }
          });
        }
      }

      if (result.challenge) {
        // Add challenge header for client to handle
        const response = NextResponse.next();
        response.headers.set('X-WAF-Challenge', result.challenge);
        return response;
      }

      return null; // Allow request to continue
    };
  }
}
