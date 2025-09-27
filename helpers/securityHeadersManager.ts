import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export interface SecurityHeaders {
  'Strict-Transport-Security': string;
  'X-Frame-Options': string;
  'X-Content-Type-Options': string;
  'Referrer-Policy': string;
  'X-XSS-Protection': string;
  'Content-Security-Policy': string;
  'Permissions-Policy': string;
  'Cross-Origin-Embedder-Policy': string;
  'Cross-Origin-Opener-Policy': string;
  'Cross-Origin-Resource-Policy': string;
}

export interface CSPDirective {
  'default-src': string[];
  'script-src': string[];
  'style-src': string[];
  'img-src': string[];
  'font-src': string[];
  'connect-src': string[];
  'media-src': string[];
  'object-src': string[];
  'child-src': string[];
  'frame-src': string[];
  'worker-src': string[];
  'manifest-src': string[];
  'form-action': string[];
  'frame-ancestors': string[];
  'base-uri': string[];
  'upgrade-insecure-requests': boolean;
}

export class SecurityHeadersManager {
  private static readonly DEFAULT_CSP: CSPDirective = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://js.stripe.com'],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'img-src': ["'self'", 'data:', 'https:', 'blob:'],
    'font-src': ["'self'", 'https://fonts.gstatic.com'],
    'connect-src': ["'self'", 'https://api.stripe.com', 'https://*.supabase.co'],
    'media-src': ["'self'", 'data:', 'blob:'],
    'object-src': ["'none'"],
    'child-src': ["'self'", 'blob:'],
    'frame-src': ["'self'", 'https://js.stripe.com', 'https://hooks.stripe.com'],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    'base-uri': ["'self'"],
    'upgrade-insecure-requests': true
  };

  // Generate comprehensive security headers
  static generateSecurityHeaders(customCSP?: Partial<CSPDirective>): SecurityHeaders {
    const csp = { ...this.DEFAULT_CSP, ...customCSP };
    
    return {
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-XSS-Protection': '1; mode=block',
      'Content-Security-Policy': this.buildCSPString(csp),
      'Permissions-Policy': this.buildPermissionsPolicy(),
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Resource-Policy': 'same-origin'
    };
  }

  // Build Content Security Policy string
  private static buildCSPString(csp: CSPDirective): string {
    const directives: string[] = [];

    for (const [directive, value] of Object.entries(csp)) {
      if (typeof value === 'boolean') {
        if (value) {
          directives.push(directive);
        }
      } else if (Array.isArray(value) && value.length > 0) {
        directives.push(`${directive} ${value.join(' ')}`);
      }
    }

    return directives.join('; ');
  }

  // Build Permissions Policy string
  private static buildPermissionsPolicy(): string {
    const permissions = [
      'camera=()',
      'microphone=()',
      'geolocation=()',
      'payment=()',
      'usb=()',
      'magnetometer=()',
      'gyroscope=()',
      'accelerometer=()',
      'ambient-light-sensor=()',
      'autoplay=()',
      'battery=()',
      'bluetooth=()',
      'clipboard-read=()',
      'clipboard-write=()',
      'display-capture=()',
      'fullscreen=(self)',
      'gamepad=()',
      'midi=()',
      'notifications=()',
      'persistent-storage=()',
      'picture-in-picture=()',
      'publickey-credentials-get=()',
      'screen-wake-lock=()',
      'serial=()',
      'speaker-selection=()',
      'sync-xhr=()',
      'unoptimized-images=()',
      'usb=()',
      'web-share=()',
      'xr-spatial-tracking=()'
    ];

    return permissions.join(', ');
  }

  // Apply security headers to Next.js response
  static applySecurityHeaders(response: NextResponse, customCSP?: Partial<CSPDirective>): NextResponse {
    const headers = this.generateSecurityHeaders(customCSP);
    
    for (const [key, value] of Object.entries(headers)) {
      response.headers.set(key, value);
    }

    return response;
  }

  // Apply security headers to middleware response
  static applySecurityHeadersToMiddleware(
    request: NextRequest,
    response: NextResponse,
    customCSP?: Partial<CSPDirective>
  ): NextResponse {
    const headers = this.generateSecurityHeaders(customCSP);
    
    // Add security headers
    for (const [key, value] of Object.entries(headers)) {
      response.headers.set(key, value);
    }

    // Add additional security headers for API routes
    if (request.nextUrl.pathname.startsWith('/api/')) {
      response.headers.set('X-API-Version', '1.0');
      response.headers.set('X-Response-Time', Date.now().toString());
    }

    return response;
  }

  // Generate CSP nonce for inline scripts
  static generateCSPNonce(): string {
    return crypto.randomBytes(16).toString('base64');
  }

  // Update CSP to include nonce
  static updateCSPWithNonce(csp: CSPDirective, nonce: string): CSPDirective {
    return {
      ...csp,
      'script-src': [...csp['script-src'], `'nonce-${nonce}'`],
      'style-src': [...csp['style-src'], `'nonce-${nonce}'`]
    };
  }

  // Validate CSP directive
  static validateCSPDirective(directive: string, value: string[]): boolean {
    const validDirectives = [
      'default-src', 'script-src', 'style-src', 'img-src', 'font-src',
      'connect-src', 'media-src', 'object-src', 'child-src', 'frame-src',
      'worker-src', 'manifest-src', 'form-action', 'frame-ancestors', 'base-uri'
    ];

    if (!validDirectives.includes(directive)) {
      return false;
    }

    const validSources = [
      "'self'", "'unsafe-inline'", "'unsafe-eval'", "'none'",
      'data:', 'blob:', 'https:', 'http:', 'ws:', 'wss:'
    ];

    return value.every(source => 
      validSources.includes(source) || 
      source.startsWith('https://') || 
      source.startsWith('http://') ||
      source.startsWith('ws://') ||
      source.startsWith('wss://') ||
      source.startsWith("'nonce-") ||
      source.startsWith("'sha256-") ||
      source.startsWith("'sha384-") ||
      source.startsWith("'sha512-")
    );
  }

  // Get security headers report
  static getSecurityHeadersReport(headers: SecurityHeaders): {
    score: number;
    recommendations: string[];
    issues: string[];
  } {
    const recommendations: string[] = [];
    const issues: string[] = [];
    let score = 100;

    // Check HSTS
    if (!headers['Strict-Transport-Security']) {
      issues.push('Missing HSTS header');
      score -= 20;
    } else if (!headers['Strict-Transport-Security'].includes('preload')) {
      recommendations.push('Consider adding preload to HSTS header');
    }

    // Check X-Frame-Options
    if (!headers['X-Frame-Options']) {
      issues.push('Missing X-Frame-Options header');
      score -= 15;
    }

    // Check X-Content-Type-Options
    if (!headers['X-Content-Type-Options']) {
      issues.push('Missing X-Content-Type-Options header');
      score -= 10;
    }

    // Check CSP
    if (!headers['Content-Security-Policy']) {
      issues.push('Missing Content Security Policy');
      score -= 25;
    } else {
      const csp = headers['Content-Security-Policy'];
      if (csp.includes("'unsafe-inline'")) {
        recommendations.push('Consider removing unsafe-inline from CSP');
      }
      if (csp.includes("'unsafe-eval'")) {
        recommendations.push('Consider removing unsafe-eval from CSP');
      }
    }

    // Check Referrer Policy
    if (!headers['Referrer-Policy']) {
      issues.push('Missing Referrer-Policy header');
      score -= 10;
    }

    // Check X-XSS-Protection
    if (!headers['X-XSS-Protection']) {
      issues.push('Missing X-XSS-Protection header');
      score -= 10;
    }

    // Check Permissions Policy
    if (!headers['Permissions-Policy']) {
      recommendations.push('Consider adding Permissions-Policy header');
      score -= 5;
    }

    // Check COOP/COEP
    if (!headers['Cross-Origin-Opener-Policy']) {
      recommendations.push('Consider adding Cross-Origin-Opener-Policy header');
    }

    if (!headers['Cross-Origin-Embedder-Policy']) {
      recommendations.push('Consider adding Cross-Origin-Embedder-Policy header');
    }

    return {
      score: Math.max(0, score),
      recommendations,
      issues
    };
  }

  // Create custom CSP for specific routes
  static createCustomCSP(route: string): Partial<CSPDirective> {
    const customCSPs: Record<string, Partial<CSPDirective>> = {
      '/api/payments': {
        'connect-src': ["'self'", 'https://api.stripe.com', 'https://hooks.stripe.com'],
        'frame-src': ["'self'", 'https://js.stripe.com', 'https://hooks.stripe.com']
      },
      '/admin': {
        'script-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net']
      },
      '/upload': {
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'media-src': ["'self'", 'data:', 'blob:']
      }
    };

    return customCSPs[route] || {};
  }
}
