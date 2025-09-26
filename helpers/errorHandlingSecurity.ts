import { NextRequest, NextResponse } from 'next/server';
import { EncryptionService } from './encryptionService';

export interface SecurityError {
  id: string;
  type: 'authentication' | 'authorization' | 'validation' | 'rate_limit' | 'suspicious_activity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  details: Record<string, any>;
  timestamp: string;
  ipAddress: string;
  userAgent: string;
  userId?: string;
  endpoint: string;
  method: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    timestamp: string;
    requestId: string;
  };
  details?: Record<string, any>;
}

export class ErrorHandlingSecurity {
  private static readonly ERROR_LOG: SecurityError[] = [];
  private static readonly MAX_LOG_SIZE = 1000;

  // Handle security errors without information leakage
  static handleSecurityError(
    request: NextRequest,
    error: Error,
    type: SecurityError['type'] = 'validation',
    severity: SecurityError['severity'] = 'medium'
  ): NextResponse {
    const errorId = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    
    // Log the security error
    const securityError: SecurityError = {
      id: errorId,
      type,
      severity,
      message: error.message,
      details: this.sanitizeErrorDetails(error),
      timestamp,
      ipAddress: this.getClientIP(request),
      userAgent: request.headers.get('user-agent') || 'unknown',
      userId: this.extractUserId(request),
      endpoint: request.nextUrl.pathname,
      method: request.method
    };

    this.logSecurityError(securityError);

    // Create safe error response
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: this.getErrorCode(type, severity),
        message: this.getSafeErrorMessage(type, severity),
        timestamp,
        requestId: errorId
      }
    };

    // Add additional details for certain error types (without sensitive info)
    if (type === 'validation') {
      errorResponse.details = this.getValidationErrorDetails(error);
    }

    const statusCode = this.getStatusCode(type, severity);
    
    return NextResponse.json(errorResponse, { 
      status: statusCode,
      headers: {
        'X-Error-ID': errorId,
        'X-Request-ID': errorId
      }
    });
  }

  // Handle authentication errors
  static handleAuthenticationError(
    request: NextRequest,
    reason: string = 'Invalid credentials'
  ): NextResponse {
    const error = new Error(reason);
    return this.handleSecurityError(request, error, 'authentication', 'high');
  }

  // Handle authorization errors
  static handleAuthorizationError(
    request: NextRequest,
    reason: string = 'Insufficient permissions'
  ): NextResponse {
    const error = new Error(reason);
    return this.handleSecurityError(request, error, 'authorization', 'high');
  }

  // Handle validation errors
  static handleValidationError(
    request: NextRequest,
    validationErrors: Record<string, string[]>
  ): NextResponse {
    const error = new Error('Validation failed');
    (error as any).validationErrors = validationErrors;
    return this.handleSecurityError(request, error, 'validation', 'medium');
  }

  // Handle rate limiting errors
  static handleRateLimitError(
    request: NextRequest,
    retryAfter: number
  ): NextResponse {
    const error = new Error('Rate limit exceeded');
    (error as any).retryAfter = retryAfter;
    
    const response = this.handleSecurityError(request, error, 'rate_limit', 'medium');
    response.headers.set('Retry-After', retryAfter.toString());
    
    return response;
  }

  // Handle suspicious activity
  static handleSuspiciousActivity(
    request: NextRequest,
    activity: string,
    details: Record<string, any> = {}
  ): NextResponse {
    const error = new Error(`Suspicious activity detected: ${activity}`);
    (error as any).activityDetails = details;
    
    return this.handleSecurityError(request, error, 'suspicious_activity', 'critical');
  }

  // Sanitize error details to prevent information leakage
  private static sanitizeErrorDetails(error: Error): Record<string, any> {
    const details: Record<string, any> = {
      name: error.name,
      stack: this.sanitizeStackTrace(error.stack)
    };

    // Add specific error details if they exist
    if ((error as any).validationErrors) {
      details.validationErrors = (error as any).validationErrors;
    }

    if ((error as any).retryAfter) {
      details.retryAfter = (error as any).retryAfter;
    }

    if ((error as any).activityDetails) {
      details.activityDetails = this.sanitizeActivityDetails((error as any).activityDetails);
    }

    return details;
  }

  // Sanitize stack trace to remove sensitive information
  private static sanitizeStackTrace(stack?: string): string {
    if (!stack) return '';

    return stack
      .split('\n')
      .map(line => {
        // Remove file paths and line numbers in production
        if (process.env.NODE_ENV === 'production') {
          return line.replace(/\/[^\s]+/g, '[REDACTED]');
        }
        return line;
      })
      .join('\n');
  }

  // Sanitize activity details
  private static sanitizeActivityDetails(details: Record<string, any>): Record<string, any> {
    const sanitized: Record<string, any> = {};
    
    for (const [key, value] of Object.entries(details)) {
      if (typeof value === 'string') {
        // Remove potential sensitive information
        sanitized[key] = value
          .replace(/password[=:]\s*\S+/gi, 'password=[REDACTED]')
          .replace(/token[=:]\s*\S+/gi, 'token=[REDACTED]')
          .replace(/key[=:]\s*\S+/gi, 'key=[REDACTED]');
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }

  // Get safe error message for client
  private static getSafeErrorMessage(type: SecurityError['type'], severity: SecurityError['severity']): string {
    const messages: Record<string, Record<string, string>> = {
      authentication: {
        low: 'Authentication required',
        medium: 'Invalid authentication credentials',
        high: 'Authentication failed',
        critical: 'Security violation detected'
      },
      authorization: {
        low: 'Access restricted',
        medium: 'Insufficient permissions',
        high: 'Access denied',
        critical: 'Unauthorized access attempt'
      },
      validation: {
        low: 'Invalid input provided',
        medium: 'Validation failed',
        high: 'Invalid request format',
        critical: 'Malformed request detected'
      },
      rate_limit: {
        low: 'Request limit reached',
        medium: 'Too many requests',
        high: 'Rate limit exceeded',
        critical: 'Abusive request pattern detected'
      },
      suspicious_activity: {
        low: 'Unusual activity detected',
        medium: 'Suspicious behavior identified',
        high: 'Security threat detected',
        critical: 'Critical security violation'
      }
    };

    return messages[type]?.[severity] || 'An error occurred';
  }

  // Get error code
  private static getErrorCode(type: SecurityError['type'], severity: SecurityError['severity']): string {
    const codes: Record<string, Record<string, string>> = {
      authentication: {
        low: 'AUTH_REQUIRED',
        medium: 'AUTH_INVALID',
        high: 'AUTH_FAILED',
        critical: 'AUTH_VIOLATION'
      },
      authorization: {
        low: 'AUTHZ_RESTRICTED',
        medium: 'AUTHZ_INSUFFICIENT',
        high: 'AUTHZ_DENIED',
        critical: 'AUTHZ_VIOLATION'
      },
      validation: {
        low: 'VALIDATION_INVALID',
        medium: 'VALIDATION_FAILED',
        high: 'VALIDATION_MALFORMED',
        critical: 'VALIDATION_VIOLATION'
      },
      rate_limit: {
        low: 'RATE_LIMIT_REACHED',
        medium: 'RATE_LIMIT_EXCEEDED',
        high: 'RATE_LIMIT_ABUSE',
        critical: 'RATE_LIMIT_VIOLATION'
      },
      suspicious_activity: {
        low: 'SUSPICIOUS_ACTIVITY',
        medium: 'SUSPICIOUS_BEHAVIOR',
        high: 'SECURITY_THREAT',
        critical: 'SECURITY_VIOLATION'
      }
    };

    return codes[type]?.[severity] || 'UNKNOWN_ERROR';
  }

  // Get HTTP status code
  private static getStatusCode(type: SecurityError['type'], severity: SecurityError['severity']): number {
    const statusCodes: Record<string, Record<string, number>> = {
      authentication: {
        low: 401,
        medium: 401,
        high: 401,
        critical: 403
      },
      authorization: {
        low: 403,
        medium: 403,
        high: 403,
        critical: 403
      },
      validation: {
        low: 400,
        medium: 400,
        high: 400,
        critical: 400
      },
      rate_limit: {
        low: 429,
        medium: 429,
        high: 429,
        critical: 429
      },
      suspicious_activity: {
        low: 400,
        medium: 400,
        high: 403,
        critical: 403
      }
    };

    return statusCodes[type]?.[severity] || 500;
  }

  // Get validation error details for client
  private static getValidationErrorDetails(error: Error): Record<string, any> {
    if ((error as any).validationErrors) {
      return {
        validationErrors: (error as any).validationErrors
      };
    }
    return {};
  }

  // Log security error
  private static logSecurityError(error: SecurityError): void {
    this.ERROR_LOG.push(error);
    
    // Keep only the most recent errors
    if (this.ERROR_LOG.length > this.MAX_LOG_SIZE) {
      this.ERROR_LOG.splice(0, this.ERROR_LOG.length - this.MAX_LOG_SIZE);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Security Error:', error);
    }

    // In production, you would send this to a security monitoring service
    if (process.env.NODE_ENV === 'production' && error.severity === 'critical') {
      this.sendSecurityAlert(error);
    }
  }

  // Send security alert
  private static sendSecurityAlert(error: SecurityError): void {
    // In a real implementation, this would send alerts to security team
    console.warn('SECURITY ALERT:', {
      type: error.type,
      severity: error.severity,
      endpoint: error.endpoint,
      ipAddress: error.ipAddress,
      timestamp: error.timestamp
    });
  }

  // Get client IP address
  private static getClientIP(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0] ||
           request.headers.get('x-real-ip') ||
           request.ip ||
           'unknown';
  }

  // Extract user ID from request
  private static extractUserId(request: NextRequest): string | undefined {
    // This would extract user ID from JWT token or session
    const authHeader = request.headers.get('authorization');
    if (authHeader) {
      // Parse JWT token to extract user ID
      // Implementation depends on your JWT setup
    }
    return undefined;
  }

  // Get security error statistics
  static getSecurityErrorStats(): {
    totalErrors: number;
    errorsByType: Record<string, number>;
    errorsBySeverity: Record<string, number>;
    recentErrors: SecurityError[];
  } {
    const errorsByType: Record<string, number> = {};
    const errorsBySeverity: Record<string, number> = {};

    for (const error of this.ERROR_LOG) {
      errorsByType[error.type] = (errorsByType[error.type] || 0) + 1;
      errorsBySeverity[error.severity] = (errorsBySeverity[error.severity] || 0) + 1;
    }

    const recentErrors = this.ERROR_LOG
      .slice(-10)
      .map(error => ({
        ...error,
        details: this.sanitizeErrorDetails({ message: error.message } as Error)
      }));

    return {
      totalErrors: this.ERROR_LOG.length,
      errorsByType,
      errorsBySeverity,
      recentErrors
    };
  }

  // Clear error log
  static clearErrorLog(): void {
    this.ERROR_LOG.length = 0;
  }
}
