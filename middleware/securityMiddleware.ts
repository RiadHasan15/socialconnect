import { NextRequest, NextResponse } from 'next/server';
import { ValidationSchemas, InputSanitizer } from '../helpers/inputValidation';
import XSSPrevention from '../helpers/xssPrevention';
import SQLInjectionPrevention from '../helpers/sqlInjectionPrevention';
import FileSecurityService from '../helpers/fileSecurityService';
import { z } from 'zod';

/**
 * Comprehensive Security Middleware
 * Integrates all security measures for complete protection
 */
export class SecurityMiddleware {
  /**
   * Create comprehensive security middleware for API routes
   */
  static withSecurity<T extends z.ZodSchema>(
    schema: T,
    options: {
      requireAuth?: boolean;
      requireAdmin?: boolean;
      rateLimit?: {
        requests: number;
        windowMs: number;
      };
      fileUpload?: boolean;
      skipXSSCheck?: boolean;
      skipSQLCheck?: boolean;
    } = {}
  ) {
    return (handler: (req: NextRequest & { sanitizedBody?: any; user?: any }) => Promise<NextResponse>) => {
      return async (req: NextRequest): Promise<NextResponse> => {
        const startTime = Date.now();
        const ip = this.getClientIP(req);
        const userAgent = req.headers.get('user-agent') || 'unknown';

        try {
          // 1. Rate limiting check
          if (options.rateLimit) {
            const rateLimitResult = this.checkRateLimit(ip, options.rateLimit);
            if (!rateLimitResult.allowed) {
              return this.createErrorResponse(
                'Rate limit exceeded',
                429,
                { resetTime: rateLimitResult.resetTime }
              );
            }
          }

          // 2. Authentication check
          if (options.requireAuth) {
            const authResult = await this.verifyAuthentication(req);
            if (!authResult.valid) {
              return this.createErrorResponse('Authentication required', 401);
            }
            (req as any).user = authResult.user;

            // Admin check
            if (options.requireAdmin && !authResult.user?.is_admin) {
              return this.createErrorResponse('Admin access required', 403);
            }
          }

          // 3. Input validation and sanitization
          let sanitizedBody: any = {};
          
          if (req.method !== 'GET' && req.method !== 'DELETE') {
            if (options.fileUpload) {
              const fileResult = await this.handleFileUpload(req);
              if (!fileResult.valid) {
                return this.createErrorResponse(fileResult.error!, 400);
              }
              sanitizedBody = fileResult.data;
            } else {
              const inputResult = await this.sanitizeInput(req, schema);
              if (!inputResult.valid) {
                return this.createErrorResponse(
                  'Input validation failed',
                  400,
                  { errors: inputResult.errors }
                );
              }
              sanitizedBody = inputResult.data;
            }
          }

          // 4. XSS prevention
          if (!options.skipXSSCheck) {
            const xssResult = this.checkForXSS(sanitizedBody);
            if (xssResult.detected) {
              await this.logSecurityEvent(ip, 'XSS_ATTEMPT', {
                patterns: xssResult.patterns,
                riskLevel: xssResult.riskLevel,
                userAgent,
              });
              
              if (xssResult.riskLevel === 'high') {
                return this.createErrorResponse('Security violation detected', 400);
              }
            }
          }

          // 5. SQL injection prevention
          if (!options.skipSQLCheck) {
            const sqlResult = this.checkForSQLInjection(sanitizedBody);
            if (sqlResult.detected) {
              await this.logSecurityEvent(ip, 'SQL_INJECTION_ATTEMPT', {
                patterns: sqlResult.patterns,
                riskLevel: sqlResult.riskLevel,
                userAgent,
              });

              // Track injection attempts
              SQLInjectionPrevention.trackInjectionAttempt(ip);
              
              if (sqlResult.riskLevel === 'high') {
                return this.createErrorResponse('Security violation detected', 400);
              }
            }
          }

          // 6. Attach sanitized data to request
          (req as any).sanitizedBody = sanitizedBody;

          // 7. Call original handler
          const response = await handler(req as any);

          // 8. Add security headers to response
          this.addSecurityHeaders(response);

          // 9. Log successful request
          await this.logSecurityEvent(ip, 'API_REQUEST', {
            method: req.method,
            path: req.nextUrl.pathname,
            statusCode: response.status,
            processingTime: Date.now() - startTime,
            userAgent,
          });

          return response;

        } catch (error) {
          // Log security error
          await this.logSecurityEvent(ip, 'SECURITY_ERROR', {
            error: String(error),
            method: req.method,
            path: req.nextUrl.pathname,
            userAgent,
          });

          return this.createErrorResponse('Internal security error', 500);
        }
      };
    };
  }

  /**
   * Extract client IP address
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

  /**
   * Rate limiting implementation
   */
  private static readonly rateLimitStore = new Map<string, {
    count: number;
    resetTime: number;
  }>();

  private static checkRateLimit(
    identifier: string,
    config: { requests: number; windowMs: number }
  ): { allowed: boolean; resetTime: number } {
    const now = Date.now();
    const existing = this.rateLimitStore.get(identifier);

    if (!existing || now > existing.resetTime) {
      this.rateLimitStore.set(identifier, {
        count: 1,
        resetTime: now + config.windowMs,
      });
      return { allowed: true, resetTime: now + config.windowMs };
    }

    if (existing.count >= config.requests) {
      return { allowed: false, resetTime: existing.resetTime };
    }

    existing.count++;
    return { allowed: true, resetTime: existing.resetTime };
  }

  /**
   * Authentication verification
   */
  private static async verifyAuthentication(req: NextRequest): Promise<{
    valid: boolean;
    user?: any;
    error?: string;
  }> {
    try {
      const authHeader = req.headers.get('authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return { valid: false, error: 'No valid authorization header' };
      }

      const token = authHeader.substring(7);
      // This would integrate with your actual auth system
      // For now, we'll return a placeholder
      return {
        valid: true,
        user: { id: 'user-id', is_admin: false },
      };
    } catch (error) {
      return { valid: false, error: 'Authentication verification failed' };
    }
  }

  /**
   * Input sanitization and validation
   */
  private static async sanitizeInput<T extends z.ZodSchema>(
    req: NextRequest,
    schema: T
  ): Promise<{
    valid: boolean;
    data?: any;
    errors?: string[];
  }> {
    try {
      const contentType = req.headers.get('content-type') || '';
      let body: any = {};

      if (contentType.includes('application/json')) {
        body = await req.json();
      } else if (contentType.includes('application/x-www-form-urlencoded')) {
        const formData = await req.formData();
        body = Object.fromEntries(formData.entries());
      }

      // Sanitize input recursively
      const sanitizedBody = this.deepSanitize(body);

      // Validate against schema
      const validation = schema.safeParse(sanitizedBody);
      if (!validation.success) {
        return {
          valid: false,
          errors: validation.error.errors.map(err => 
            `${err.path.join('.')}: ${err.message}`
          ),
        };
      }

      return { valid: true, data: validation.data };
    } catch (error) {
      return { valid: false, errors: [`Input parsing error: ${error}`] };
    }
  }

  /**
   * Deep sanitization of input objects
   */
  private static deepSanitize(obj: any): any {
    if (typeof obj === 'string') {
      let sanitized = InputSanitizer.removeXSSPayloads(obj);
      sanitized = InputSanitizer.sanitizeSQL(sanitized);
      sanitized = InputSanitizer.sanitizeText(sanitized);
      return sanitized;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.deepSanitize(item));
    }

    if (obj && typeof obj === 'object') {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(obj)) {
        const sanitizedKey = key.replace(/[^a-zA-Z0-9_]/g, '');
        sanitized[sanitizedKey] = this.deepSanitize(value);
      }
      return sanitized;
    }

    return obj;
  }

  /**
   * File upload handling
   */
  private static async handleFileUpload(req: NextRequest): Promise<{
    valid: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      const contentType = req.headers.get('content-type');
      if (!contentType?.includes('multipart/form-data')) {
        return { valid: false, error: 'Invalid content type for file upload' };
      }

      const formData = await req.formData();
      const files: Array<{ file: File; validation: any }> = [];
      const fields: Record<string, any> = {};

      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          // This would integrate with actual file validation
          files.push({
            file: value,
            validation: { isValid: true, reasons: [] },
          });
        } else {
          fields[key] = this.deepSanitize(value);
        }
      }

      return { valid: true, data: { files, fields } };
    } catch (error) {
      return { valid: false, error: `File upload error: ${error}` };
    }
  }

  /**
   * XSS detection in input data
   */
  private static checkForXSS(data: any): {
    detected: boolean;
    patterns: string[];
    riskLevel: 'low' | 'medium' | 'high';
  } {
    const results = this.analyzeObjectForXSS(data);
    return {
      detected: results.patterns.length > 0,
      patterns: results.patterns,
      riskLevel: results.highestRisk,
    };
  }

  private static analyzeObjectForXSS(obj: any, patterns: string[] = []): {
    patterns: string[];
    highestRisk: 'low' | 'medium' | 'high';
  } {
    let highestRisk: 'low' | 'medium' | 'high' = 'low';

    if (typeof obj === 'string') {
      const xssResult = XSSPrevention.detectXSS(obj);
      if (xssResult.isXSS) {
        patterns.push(...xssResult.patterns);
        if (xssResult.riskLevel === 'high' || 
           (xssResult.riskLevel === 'medium' && highestRisk === 'low')) {
          highestRisk = xssResult.riskLevel as 'high' | 'medium';
        }
      }
    } else if (Array.isArray(obj)) {
      for (const item of obj) {
        const result = this.analyzeObjectForXSS(item, patterns);
        if (result.highestRisk === 'high' || 
           (result.highestRisk === 'medium' && highestRisk === 'low')) {
          highestRisk = result.highestRisk;
        }
      }
    } else if (obj && typeof obj === 'object') {
      for (const value of Object.values(obj)) {
        const result = this.analyzeObjectForXSS(value, patterns);
        if (result.highestRisk === 'high' || 
           (result.highestRisk === 'medium' && highestRisk === 'low')) {
          highestRisk = result.highestRisk;
        }
      }
    }

    return { patterns, highestRisk };
  }

  /**
   * SQL injection detection in input data
   */
  private static checkForSQLInjection(data: any): {
    detected: boolean;
    patterns: string[];
    riskLevel: 'low' | 'medium' | 'high';
  } {
    const results = this.analyzeObjectForSQL(data);
    return {
      detected: results.patterns.length > 0,
      patterns: results.patterns,
      riskLevel: results.highestRisk,
    };
  }

  private static analyzeObjectForSQL(obj: any, patterns: string[] = []): {
    patterns: string[];
    highestRisk: 'low' | 'medium' | 'high';
  } {
    let highestRisk: 'low' | 'medium' | 'high' = 'low';

    if (typeof obj === 'string') {
      const sqlResult = SQLInjectionPrevention.detectSQLInjection(obj);
      if (sqlResult.isSQLInjection) {
        patterns.push(...sqlResult.patterns);
        if (sqlResult.riskLevel === 'high' || 
           (sqlResult.riskLevel === 'medium' && highestRisk === 'low')) {
          highestRisk = sqlResult.riskLevel as 'high' | 'medium';
        }
      }
    } else if (Array.isArray(obj)) {
      for (const item of obj) {
        const result = this.analyzeObjectForSQL(item, patterns);
        if (result.highestRisk === 'high' || 
           (result.highestRisk === 'medium' && highestRisk === 'low')) {
          highestRisk = result.highestRisk;
        }
      }
    } else if (obj && typeof obj === 'object') {
      for (const value of Object.values(obj)) {
        const result = this.analyzeObjectForSQL(value, patterns);
        if (result.highestRisk === 'high' || 
           (result.highestRisk === 'medium' && highestRisk === 'low')) {
          highestRisk = result.highestRisk;
        }
      }
    }

    return { patterns, highestRisk };
  }

  /**
   * Add security headers to response
   */
  private static addSecurityHeaders(response: NextResponse): void {
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    response.headers.set('Content-Security-Policy', XSSPrevention.generateCSP());
    
    // HSTS for production
    if (process.env.NODE_ENV === 'production') {
      response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  }

  /**
   * Create standardized error response
   */
  private static createErrorResponse(
    message: string,
    status: number,
    details?: any
  ): NextResponse {
    return NextResponse.json(
      {
        error: message,
        timestamp: new Date().toISOString(),
        ...(details && { details }),
      },
      { status }
    );
  }

  /**
   * Log security events for monitoring
   */
  private static async logSecurityEvent(
    ip: string,
    eventType: string,
    details: any
  ): Promise<void> {
    const logEntry = {
      timestamp: new Date().toISOString(),
      ip,
      eventType,
      details,
    };

    // In production, this would log to a secure audit system
    console.log('Security Event:', JSON.stringify(logEntry));
  }
}

export default SecurityMiddleware;
