import { NextRequest, NextResponse } from 'next/server';

export interface HoneypotEndpoint {
  id: string;
  name: string;
  path: string;
  description: string;
  type: 'admin' | 'api' | 'login' | 'file' | 'database' | 'custom';
  enabled: boolean;
  responseType: 'fake_data' | 'error' | 'redirect' | 'delay';
  fakeData?: any;
  errorCode?: number;
  redirectUrl?: string;
  delayMs?: number;
  hitCount: number;
  lastHit: string | null;
  created: string;
}

export interface HoneypotHit {
  id: string;
  endpointId: string;
  endpointName: string;
  ipAddress: string;
  userAgent: string;
  requestMethod: string;
  requestPath: string;
  requestBody?: string;
  headers: Record<string, string>;
  timestamp: string;
  responseType: string;
  responseTime: number;
  suspicious: boolean;
  botDetected: boolean;
  country?: string;
  isp?: string;
}

export interface HoneypotStats {
  totalHits: number;
  hitsByType: Record<string, number>;
  hitsByCountry: Record<string, number>;
  topAttackers: Array<{ ip: string; hits: number; lastSeen: string }>;
  recentHits: HoneypotHit[];
  suspiciousHits: number;
  botHits: number;
}

export class HoneypotService {
  private static readonly HONEYPOT_ENDPOINTS: HoneypotEndpoint[] = [
    // Admin endpoints
    {
      id: 'admin_login',
      name: 'Admin Login Honeypot',
      path: '/admin/login',
      description: 'Fake admin login endpoint',
      type: 'admin',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { success: true, token: 'fake_admin_token_12345' },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },
    {
      id: 'admin_dashboard',
      name: 'Admin Dashboard Honeypot',
      path: '/admin/dashboard',
      description: 'Fake admin dashboard',
      type: 'admin',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { users: 1000, revenue: 50000, alerts: 0 },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },
    {
      id: 'admin_users',
      name: 'Admin Users Honeypot',
      path: '/admin/users',
      description: 'Fake admin users endpoint',
      type: 'admin',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { users: [{ id: 1, name: 'admin', email: 'admin@fake.com' }] },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },

    // API endpoints
    {
      id: 'api_keys',
      name: 'API Keys Honeypot',
      path: '/api/keys',
      description: 'Fake API keys endpoint',
      type: 'api',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { keys: ['fake_key_1', 'fake_key_2', 'fake_key_3'] },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },
    {
      id: 'api_config',
      name: 'API Config Honeypot',
      path: '/api/config',
      description: 'Fake API configuration endpoint',
      type: 'api',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { database: 'fake_db', secret: 'fake_secret' },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },

    // Login endpoints
    {
      id: 'wp_admin',
      name: 'WordPress Admin Honeypot',
      path: '/wp-admin',
      description: 'Fake WordPress admin',
      type: 'login',
      enabled: true,
      responseType: 'redirect',
      redirectUrl: '/wp-admin/login.php',
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },
    {
      id: 'phpmyadmin',
      name: 'phpMyAdmin Honeypot',
      path: '/phpmyadmin',
      description: 'Fake phpMyAdmin',
      type: 'login',
      enabled: true,
      responseType: 'error',
      errorCode: 404,
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },

    // File endpoints
    {
      id: 'backup_files',
      name: 'Backup Files Honeypot',
      path: '/backup',
      description: 'Fake backup files',
      type: 'file',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { files: ['backup_2024.sql', 'config_backup.zip'] },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },
    {
      id: 'config_files',
      name: 'Config Files Honeypot',
      path: '/config',
      description: 'Fake configuration files',
      type: 'file',
      enabled: true,
      responseType: 'fake_data',
      fakeData: { database: { host: 'localhost', user: 'root', pass: 'fake' } },
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    },

    // Database endpoints
    {
      id: 'database_dump',
      name: 'Database Dump Honeypot',
      path: '/db/dump.sql',
      description: 'Fake database dump',
      type: 'database',
      enabled: true,
      responseType: 'fake_data',
      fakeData: '-- Fake database dump\nCREATE TABLE fake_users (id INT, name VARCHAR(255));',
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    }
  ];

  private static readonly HONEYPOT_HITS: HoneypotHit[] = [];
  private static readonly MAX_HITS = 50000;

  // Check if request matches honeypot endpoint
  static async checkHoneypot(request: NextRequest): Promise<{
    isHoneypot: boolean;
    endpoint?: HoneypotEndpoint;
    response?: NextResponse;
  }> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Find matching honeypot endpoint
    const endpoint = this.HONEYPOT_ENDPOINTS.find(ep => 
      ep.enabled && path.includes(ep.path)
    );

    if (!endpoint) {
      return { isHoneypot: false };
    }

    // Record the hit
    const hit = await this.recordHoneypotHit(request, endpoint);

    // Generate response based on endpoint type
    const response = this.generateHoneypotResponse(endpoint, hit);

    // Update endpoint statistics
    endpoint.hitCount++;
    endpoint.lastHit = new Date().toISOString();

    return {
      isHoneypot: true,
      endpoint,
      response
    };
  }

  // Record honeypot hit
  private static async recordHoneypotHit(request: NextRequest, endpoint: HoneypotEndpoint): Promise<HoneypotHit> {
    const startTime = Date.now();
    const ipAddress = this.getClientIP(request);
    const userAgent = request.headers.get('user-agent') || '';
    const method = request.method;
    const url = request.url;

    // Get request body for POST requests
    let requestBody: string | undefined;
    if (method === 'POST' || method === 'PUT') {
      try {
        requestBody = await request.clone().text();
      } catch (error) {
        // Ignore body parsing errors
      }
    }

    // Extract headers
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });

    // Analyze if hit is suspicious
    const suspicious = this.analyzeSuspiciousActivity(request, endpoint);
    const botDetected = this.detectBotActivity(request);

    const hit: HoneypotHit = {
      id: crypto.randomUUID(),
      endpointId: endpoint.id,
      endpointName: endpoint.name,
      ipAddress,
      userAgent,
      requestMethod: method,
      requestPath: url,
      requestBody,
      headers,
      timestamp: new Date().toISOString(),
      responseType: endpoint.responseType,
      responseTime: Date.now() - startTime,
      suspicious,
      botDetected
    };

    // Add to hits log
    this.HONEYPOT_HITS.push(hit);

    // Keep only recent hits
    if (this.HONEYPOT_HITS.length > this.MAX_HITS) {
      this.HONEYPOT_HITS.splice(0, this.HONEYPOT_HITS.length - this.MAX_HITS);
    }

    // Log suspicious activity
    if (suspicious) {
      this.logSuspiciousActivity(hit);
    }

    return hit;
  }

  // Generate honeypot response
  private static generateHoneypotResponse(endpoint: HoneypotEndpoint, hit: HoneypotHit): NextResponse {
    switch (endpoint.responseType) {
      case 'fake_data':
        return new NextResponse(JSON.stringify(endpoint.fakeData), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-Honeypot': 'true',
            'X-Honeypot-Endpoint': endpoint.id
          }
        });

      case 'error':
        return new NextResponse('Not Found', {
          status: endpoint.errorCode || 404,
          headers: {
            'X-Honeypot': 'true',
            'X-Honeypot-Endpoint': endpoint.id
          }
        });

      case 'redirect':
        return NextResponse.redirect(endpoint.redirectUrl || '/', {
          headers: {
            'X-Honeypot': 'true',
            'X-Honeypot-Endpoint': endpoint.id
          }
        });

      case 'delay':
        // Simulate delay by adding headers
        return new NextResponse('Processing...', {
          status: 200,
          headers: {
            'X-Honeypot': 'true',
            'X-Honeypot-Endpoint': endpoint.id,
            'X-Delay': (endpoint.delayMs || 5000).toString()
          }
        });

      default:
        return new NextResponse('OK', {
          status: 200,
          headers: {
            'X-Honeypot': 'true',
            'X-Honeypot-Endpoint': endpoint.id
          }
        });
    }
  }

  // Analyze suspicious activity
  private static analyzeSuspiciousActivity(request: NextRequest, endpoint: HoneypotEndpoint): boolean {
    const userAgent = request.headers.get('user-agent') || '';
    const ipAddress = this.getClientIP(request);
    const method = request.method;

    // Check for bot user agents
    if (userAgent.includes('bot') || userAgent.includes('crawler') || userAgent.includes('spider')) {
      return true;
    }

    // Check for suspicious request methods
    if (method === 'POST' && endpoint.type === 'admin') {
      return true;
    }

    // Check for rapid requests from same IP
    const recentHits = this.HONEYPOT_HITS.filter(hit => 
      hit.ipAddress === ipAddress && 
      Date.now() - new Date(hit.timestamp).getTime() < 60000 // Last minute
    );

    if (recentHits.length > 5) {
      return true;
    }

    // Check for missing standard headers
    const acceptHeader = request.headers.get('accept');
    const acceptLanguage = request.headers.get('accept-language');
    
    if (!acceptHeader || !acceptLanguage) {
      return true;
    }

    return false;
  }

  // Detect bot activity
  private static detectBotActivity(request: NextRequest): boolean {
    const userAgent = request.headers.get('user-agent') || '';
    
    // Known bot patterns
    const botPatterns = [
      /bot/i, /crawler/i, /spider/i, /scraper/i,
      /curl/i, /wget/i, /python/i, /java/i, /php/i,
      /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i
    ];

    return botPatterns.some(pattern => pattern.test(userAgent));
  }

  // Log suspicious activity
  private static logSuspiciousActivity(hit: HoneypotHit): void {
    console.warn('HONEYPOT SUSPICIOUS ACTIVITY:', {
      endpoint: hit.endpointName,
      ip: hit.ipAddress,
      userAgent: hit.userAgent,
      method: hit.requestMethod,
      timestamp: hit.timestamp,
      suspicious: hit.suspicious,
      botDetected: hit.botDetected
    });

    // In production, send to security monitoring
    if (process.env.NODE_ENV === 'production') {
      this.sendSecurityAlert(hit);
    }
  }

  // Send security alert
  private static sendSecurityAlert(hit: HoneypotHit): void {
    // In a real implementation, this would send alerts to security team
    console.warn('HONEYPOT SECURITY ALERT:', {
      endpoint: hit.endpointName,
      ip: hit.ipAddress,
      suspicious: hit.suspicious,
      botDetected: hit.botDetected,
      timestamp: hit.timestamp
    });
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           'unknown';
  }

  // Get honeypot statistics
  static getHoneypotStats(): HoneypotStats {
    const hitsByType: Record<string, number> = {};
    const hitsByCountry: Record<string, number> = {};
    const ipHits: Record<string, { hits: number; lastSeen: string }> = {};

    for (const hit of this.HONEYPOT_HITS) {
      // Count by type
      const endpoint = this.HONEYPOT_ENDPOINTS.find(ep => ep.id === hit.endpointId);
      if (endpoint) {
        hitsByType[endpoint.type] = (hitsByType[endpoint.type] || 0) + 1;
      }

      // Count by country (if available)
      if (hit.country) {
        hitsByCountry[hit.country] = (hitsByCountry[hit.country] || 0) + 1;
      }

      // Count by IP
      if (ipHits[hit.ipAddress]) {
        ipHits[hit.ipAddress].hits++;
        if (hit.timestamp > ipHits[hit.ipAddress].lastSeen) {
          ipHits[hit.ipAddress].lastSeen = hit.timestamp;
        }
      } else {
        ipHits[hit.ipAddress] = { hits: 1, lastSeen: hit.timestamp };
      }
    }

    const topAttackers = Object.entries(ipHits)
      .map(([ip, data]) => ({ ip, hits: data.hits, lastSeen: data.lastSeen }))
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 10);

    const suspiciousHits = this.HONEYPOT_HITS.filter(hit => hit.suspicious).length;
    const botHits = this.HONEYPOT_HITS.filter(hit => hit.botDetected).length;

    const recentHits = this.HONEYPOT_HITS
      .slice(-20)
      .reverse();

    return {
      totalHits: this.HONEYPOT_HITS.length,
      hitsByType,
      hitsByCountry,
      topAttackers,
      recentHits,
      suspiciousHits,
      botHits
    };
  }

  // Add custom honeypot endpoint
  static addHoneypotEndpoint(endpoint: Omit<HoneypotEndpoint, 'id' | 'hitCount' | 'lastHit' | 'created'>): HoneypotEndpoint {
    const newEndpoint: HoneypotEndpoint = {
      ...endpoint,
      id: crypto.randomUUID(),
      hitCount: 0,
      lastHit: null,
      created: new Date().toISOString()
    };

    this.HONEYPOT_ENDPOINTS.push(newEndpoint);
    return newEndpoint;
  }

  // Update honeypot endpoint
  static updateHoneypotEndpoint(endpointId: string, updates: Partial<HoneypotEndpoint>): boolean {
    const endpointIndex = this.HONEYPOT_ENDPOINTS.findIndex(ep => ep.id === endpointId);
    if (endpointIndex === -1) return false;

    this.HONEYPOT_ENDPOINTS[endpointIndex] = { 
      ...this.HONEYPOT_ENDPOINTS[endpointIndex], 
      ...updates 
    };
    return true;
  }

  // Get all honeypot endpoints
  static getAllHoneypotEndpoints(): HoneypotEndpoint[] {
    return [...this.HONEYPOT_ENDPOINTS];
  }

  // Get honeypot hits
  static getHoneypotHits(limit: number = 100): HoneypotHit[] {
    return this.HONEYPOT_HITS
      .slice(-limit)
      .reverse();
  }

  // Clear honeypot hits
  static clearHoneypotHits(): void {
    this.HONEYPOT_HITS.length = 0;
  }

  // Create honeypot middleware
  static createHoneypotMiddleware() {
    return async (request: NextRequest): Promise<NextResponse | null> => {
      const result = await this.checkHoneypot(request);
      
      if (result.isHoneypot && result.response) {
        return result.response;
      }

      return null; // Allow request to continue
    };
  }
}
