import { EncryptionService } from './encryptionService';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export interface SecureCookieConfig {
  name: string;
  value: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'strict' | 'lax' | 'none';
  maxAge: number;
  domain?: string;
  path: string;
  encrypted: boolean;
}

export interface SessionCookie {
  sessionId: string;
  userId: string;
  expiresAt: string;
  ipAddress: string;
  userAgent: string;
  encrypted: boolean;
}

export class SecureCookieManager {
  private static readonly ENCRYPTION_KEY = process.env.COOKIE_ENCRYPTION_KEY || EncryptionService.generateKey();
  private static readonly DEFAULT_MAX_AGE = 7 * 24 * 60 * 60; // 7 days
  private static readonly SESSION_MAX_AGE = 24 * 60 * 60; // 24 hours

  // Set secure cookie
  static setSecureCookie(
    response: NextResponse,
    config: SecureCookieConfig
  ): NextResponse {
    const cookieValue = config.encrypted 
      ? this.encryptCookieValue(config.value)
      : config.value;

    const cookieString = this.buildCookieString({
      ...config,
      value: cookieValue
    });

    response.headers.append('Set-Cookie', cookieString);
    return response;
  }

  // Get secure cookie
  static getSecureCookie(request: NextRequest, name: string, encrypted: boolean = true): string | null {
    const cookieValue = request.cookies.get(name)?.value;
    
    if (!cookieValue) {
      return null;
    }

    if (encrypted) {
      try {
        return this.decryptCookieValue(cookieValue);
      } catch (error) {
        console.error(`Failed to decrypt cookie ${name}:`, error);
        return null;
      }
    }

    return cookieValue;
  }

  // Set session cookie
  static setSessionCookie(
    response: NextResponse,
    sessionData: Omit<SessionCookie, 'encrypted'>
  ): NextResponse {
    const sessionCookie: SessionCookie = {
      ...sessionData,
      encrypted: true
    };

    const encryptedValue = this.encryptCookieValue(JSON.stringify(sessionCookie));

    return this.setSecureCookie(response, {
      name: 'session',
      value: encryptedValue,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: this.SESSION_MAX_AGE,
      path: '/',
      encrypted: false // Already encrypted above
    });
  }

  // Get session cookie
  static getSessionCookie(request: NextRequest): SessionCookie | null {
    const cookieValue = this.getSecureCookie(request, 'session', true);
    
    if (!cookieValue) {
      return null;
    }

    try {
      const sessionData = JSON.parse(cookieValue) as SessionCookie;
      
      // Validate session
      if (this.isSessionValid(sessionData)) {
        return sessionData;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to parse session cookie:', error);
      return null;
    }
  }

  // Set authentication cookie
  static setAuthCookie(
    response: NextResponse,
    token: string,
    rememberMe: boolean = false
  ): NextResponse {
    const maxAge = rememberMe ? this.DEFAULT_MAX_AGE : this.SESSION_MAX_AGE;
    
    return this.setSecureCookie(response, {
      name: 'auth_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge,
      path: '/',
      encrypted: true
    });
  }

  // Get authentication cookie
  static getAuthCookie(request: NextRequest): string | null {
    return this.getSecureCookie(request, 'auth_token', true);
  }

  // Set CSRF token cookie
  static setCSRFTokenCookie(response: NextResponse, token: string): NextResponse {
    return this.setSecureCookie(response, {
      name: 'csrf_token',
      value: token,
      httpOnly: false, // Needs to be accessible to JavaScript
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: this.SESSION_MAX_AGE,
      path: '/',
      encrypted: false
    });
  }

  // Get CSRF token cookie
  static getCSRFTokenCookie(request: NextRequest): string | null {
    return this.getSecureCookie(request, 'csrf_token', false);
  }

  // Set preference cookie
  static setPreferenceCookie(
    response: NextResponse,
    preferences: Record<string, any>
  ): NextResponse {
    return this.setSecureCookie(response, {
      name: 'preferences',
      value: JSON.stringify(preferences),
      httpOnly: false, // Needs to be accessible to JavaScript
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: this.DEFAULT_MAX_AGE,
      path: '/',
      encrypted: true
    });
  }

  // Get preference cookie
  static getPreferenceCookie(request: NextRequest): Record<string, any> | null {
    const cookieValue = this.getSecureCookie(request, 'preferences', true);
    
    if (!cookieValue) {
      return null;
    }

    try {
      return JSON.parse(cookieValue);
    } catch (error) {
      console.error('Failed to parse preferences cookie:', error);
      return null;
    }
  }

  // Clear cookie
  static clearCookie(response: NextResponse, name: string, path: string = '/'): NextResponse {
    const cookieString = this.buildCookieString({
      name,
      value: '',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path,
      encrypted: false
    });

    response.headers.append('Set-Cookie', cookieString);
    return response;
  }

  // Clear all authentication cookies
  static clearAuthCookies(response: NextResponse): NextResponse {
    const cookiesToClear = ['session', 'auth_token', 'csrf_token'];
    
    for (const cookieName of cookiesToClear) {
      this.clearCookie(response, cookieName);
    }

    return response;
  }

  // Encrypt cookie value
  private static encryptCookieValue(value: string): string {
    const encrypted = EncryptionService.encrypt(value, this.ENCRYPTION_KEY);
    return JSON.stringify(encrypted);
  }

  // Decrypt cookie value
  private static decryptCookieValue(encryptedValue: string): string {
    try {
      const encrypted = JSON.parse(encryptedValue);
      return EncryptionService.decrypt(encrypted, this.ENCRYPTION_KEY);
    } catch (error) {
      throw new Error('Failed to decrypt cookie value');
    }
  }

  // Build cookie string
  private static buildCookieString(config: SecureCookieConfig): string {
    const parts: string[] = [
      `${config.name}=${config.value}`,
      `Path=${config.path}`,
      `Max-Age=${config.maxAge}`,
      `SameSite=${config.sameSite}`
    ];

    if (config.httpOnly) {
      parts.push('HttpOnly');
    }

    if (config.secure) {
      parts.push('Secure');
    }

    if (config.domain) {
      parts.push(`Domain=${config.domain}`);
    }

    return parts.join('; ');
  }

  // Validate session
  private static isSessionValid(session: SessionCookie): boolean {
    const now = new Date();
    const expiresAt = new Date(session.expiresAt);
    
    return expiresAt > now;
  }

  // Generate secure cookie configuration
  static generateSecureConfig(): {
    cookieEncryptionKey: string;
    sessionSecret: string;
    csrfSecret: string;
  } {
    return {
      cookieEncryptionKey: EncryptionService.generateKey(),
      sessionSecret: crypto.randomBytes(64).toString('hex'),
      csrfSecret: crypto.randomBytes(32).toString('hex')
    };
  }

  // Validate cookie security
  static validateCookieSecurity(request: NextRequest): {
    secure: boolean;
    issues: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check if running over HTTPS
    const isHTTPS = request.headers.get('x-forwarded-proto') === 'https' || 
                   request.url.startsWith('https://');

    if (!isHTTPS && process.env.NODE_ENV === 'production') {
      issues.push('Cookies should only be set over HTTPS in production');
    }

    // Check for secure cookie flags
    const cookies = request.cookies.getAll();
    
    for (const cookie of cookies) {
      const cookieHeader = request.headers.get('cookie');
      if (cookieHeader) {
        const cookieString = cookieHeader.split(';').find(c => c.trim().startsWith(cookie.name));
        
        if (cookieString) {
          if (!cookieString.includes('Secure') && isHTTPS) {
            recommendations.push(`Cookie ${cookie.name} should have Secure flag`);
          }
          
          if (!cookieString.includes('HttpOnly') && cookie.name !== 'csrf_token' && cookie.name !== 'preferences') {
            recommendations.push(`Cookie ${cookie.name} should have HttpOnly flag`);
          }
          
          if (!cookieString.includes('SameSite')) {
            recommendations.push(`Cookie ${cookie.name} should have SameSite flag`);
          }
        }
      }
    }

    return {
      secure: issues.length === 0,
      issues,
      recommendations
    };
  }

  // Get cookie analytics
  static getCookieAnalytics(request: NextRequest): {
    totalCookies: number;
    secureCookies: number;
    httpOnlyCookies: number;
    sameSiteCookies: number;
    cookieNames: string[];
  } {
    const cookies = request.cookies.getAll();
    const cookieHeader = request.headers.get('cookie') || '';
    
    let secureCookies = 0;
    let httpOnlyCookies = 0;
    let sameSiteCookies = 0;

    for (const cookie of cookies) {
      if (cookieHeader.includes(`${cookie.name}=`)) {
        if (cookieHeader.includes('Secure')) secureCookies++;
        if (cookieHeader.includes('HttpOnly')) httpOnlyCookies++;
        if (cookieHeader.includes('SameSite')) sameSiteCookies++;
      }
    }

    return {
      totalCookies: cookies.length,
      secureCookies,
      httpOnlyCookies,
      sameSiteCookies,
      cookieNames: cookies.map(c => c.name)
    };
  }
}
