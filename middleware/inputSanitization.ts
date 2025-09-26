import { NextRequest, NextResponse } from 'next/server';
import { ValidationSchemas, InputSanitizer, ContentValidator } from '../helpers/inputValidation';
import { z } from 'zod';

export interface SanitizedRequest extends NextRequest {
  sanitizedBody?: any;
  validationErrors?: string[];
}

/**
 * Input sanitization middleware for API routes
 */
export function withInputSanitization<T extends z.ZodSchema>(
  schema: T,
  handler: (req: SanitizedRequest, res: NextResponse) => Promise<NextResponse>
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      // Parse request body
      let body: any = {};
      
      if (req.method !== 'GET' && req.method !== 'DELETE') {
        const contentType = req.headers.get('content-type') || '';
        
        if (contentType.includes('application/json')) {
          body = await req.json();
        } else if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
          const formData = await req.formData();
          body = Object.fromEntries(formData.entries());
        }
      }

      // Sanitize input data
      const sanitizedBody = sanitizeInputData(body);

      // Validate against schema
      const validation = schema.safeParse(sanitizedBody);
      
      if (!validation.success) {
        return NextResponse.json(
          {
            error: 'Input validation failed',
            details: validation.error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
            })),
          },
          { status: 400 }
        );
      }

      // Additional content validation for text fields
      const contentValidationErrors = validateContentFields(sanitizedBody);
      if (contentValidationErrors.length > 0) {
        return NextResponse.json(
          {
            error: 'Content validation failed',
            details: contentValidationErrors,
          },
          { status: 400 }
        );
      }

      // Attach sanitized data to request
      const sanitizedRequest = req as SanitizedRequest;
      sanitizedRequest.sanitizedBody = validation.data;

      // Call the original handler
      return await handler(sanitizedRequest, NextResponse.next());
    } catch (error) {
      console.error('Input sanitization error:', error);
      return NextResponse.json(
        { error: 'Invalid request format' },
        { status: 400 }
      );
    }
  };
}

/**
 * Recursively sanitize input data object
 */
function sanitizeInputData(data: any): any {
  if (typeof data === 'string') {
    // Remove XSS payloads
    let sanitized = InputSanitizer.removeXSSPayloads(data);
    
    // Remove SQL injection patterns
    sanitized = InputSanitizer.sanitizeSQL(sanitized);
    
    // Sanitize HTML if it appears to contain HTML
    if (data.includes('<') || data.includes('>')) {
      sanitized = InputSanitizer.sanitizeHTML(sanitized);
    }
    
    return sanitized.trim();
  }
  
  if (Array.isArray(data)) {
    return data.map(item => sanitizeInputData(item));
  }
  
  if (data && typeof data === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      // Sanitize object keys
      const sanitizedKey = key.replace(/[^a-zA-Z0-9_]/g, '');
      sanitized[sanitizedKey] = sanitizeInputData(value);
    }
    return sanitized;
  }
  
  return data;
}

/**
 * Validate content fields for spam and inappropriate content
 */
function validateContentFields(data: any): Array<{ field: string; message: string }> {
  const errors: Array<{ field: string; message: string }> = [];
  
  // Check text content fields
  const textFields = ['content', 'caption', 'bio', 'message', 'description', 'notes'];
  
  for (const field of textFields) {
    if (data[field] && typeof data[field] === 'string') {
      const validation = ContentValidator.validateContentStructure(data[field]);
      if (!validation.isValid) {
        errors.push({
          field,
          message: validation.errors.join(', '),
        });
      }
    }
  }
  
  return errors;
}

/**
 * File upload sanitization middleware
 */
export function withFileUploadSanitization(
  handler: (req: SanitizedRequest, res: NextResponse) => Promise<NextResponse>
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      if (!req.headers.get('content-type')?.includes('multipart/form-data')) {
        return NextResponse.json(
          { error: 'Invalid content type for file upload' },
          { status: 400 }
        );
      }

      const formData = await req.formData();
      const files: File[] = [];
      const fields: Record<string, any> = {};

      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          // Validate file
          const fileValidation = validateFile(value);
          if (!fileValidation.isValid) {
            return NextResponse.json(
              {
                error: 'File validation failed',
                details: fileValidation.errors,
              },
              { status: 400 }
            );
          }
          files.push(value);
        } else {
          fields[key] = sanitizeInputData(value);
        }
      }

      // Attach sanitized data to request
      const sanitizedRequest = req as SanitizedRequest;
      sanitizedRequest.sanitizedBody = { files, fields };

      return await handler(sanitizedRequest, NextResponse.next());
    } catch (error) {
      console.error('File upload sanitization error:', error);
      return NextResponse.json(
        { error: 'Invalid file upload format' },
        { status: 400 }
      );
    }
  };
}

/**
 * Validate uploaded files
 */
function validateFile(file: File): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check file size (100MB limit)
  if (file.size > 100 * 1024 * 1024) {
    errors.push('File size exceeds 100MB limit');
  }

  // Check file type
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/quicktime', 'video/x-msvideo',
    'application/pdf', 'text/plain'
  ];

  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type ${file.type} is not allowed`);
  }

  // Sanitize filename
  const sanitizedName = InputSanitizer.sanitizeFilename(file.name);
  if (sanitizedName !== file.name) {
    // Note: We can't modify the File object, but we can note the issue
    console.warn(`Filename sanitized: ${file.name} -> ${sanitizedName}`);
  }

  // Check for dangerous file extensions
  const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com', '.vbs', '.js', '.jar'];
  const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
  
  if (dangerousExtensions.includes(fileExtension)) {
    errors.push('File type is not allowed for security reasons');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Rate limiting for input validation
 */
const validationAttempts = new Map<string, { count: number; resetTime: number }>();

export function checkValidationRateLimit(identifier: string): boolean {
  const now = Date.now();
  const limit = 100; // 100 validation attempts per hour
  const windowMs = 60 * 60 * 1000; // 1 hour

  const attempts = validationAttempts.get(identifier);
  
  if (!attempts || now > attempts.resetTime) {
    validationAttempts.set(identifier, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (attempts.count >= limit) {
    return false;
  }

  attempts.count++;
  return true;
}

/**
 * CAPTCHA integration for suspicious validation patterns
 */
export function requiresCaptcha(req: NextRequest): boolean {
  const userAgent = req.headers.get('user-agent');
  const xForwardedFor = req.headers.get('x-forwarded-for');
  const cfConnectingIp = req.headers.get('cf-connecting-ip');
  const ip = xForwardedFor?.split(',')[0] || cfConnectingIp || 'unknown';

  // Check if user agent looks suspicious
  if (!userAgent || userAgent.length < 10) {
    return true;
  }

  // Check validation rate limit
  if (!checkValidationRateLimit(ip)) {
    return true;
  }

  return false;
}

export default withInputSanitization;
