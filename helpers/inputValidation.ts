import { z } from 'zod';
import DOMPurify from 'dompurify';
import validator from 'validator';

// Common validation schemas
export const ValidationSchemas = {
  // User input schemas
  userProfile: z.object({
    username: z.string()
      .min(3, 'Username must be at least 3 characters')
      .max(30, 'Username must be at most 30 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
    displayName: z.string()
      .min(1, 'Display name is required')
      .max(50, 'Display name must be at most 50 characters')
      .regex(/^[a-zA-Z0-9\s\-_'.,!@#$%^&*()+=\[\]{}|\\:";'<>?]+$/, 'Display name contains invalid characters'),
    bio: z.string()
      .max(500, 'Bio must be at most 500 characters')
      .optional(),
    email: z.string()
      .email('Invalid email address')
      .max(254, 'Email must be at most 254 characters'),
    phone: z.string()
      .optional()
      .refine((phone) => !phone || validator.isMobilePhone(phone), 'Invalid phone number'),
    website: z.string()
      .optional()
      .refine((url) => !url || validator.isURL(url, { require_protocol: true }), 'Invalid website URL'),
    location: z.string()
      .max(100, 'Location must be at most 100 characters')
      .optional(),
  }),

  // Content creation schemas
  postContent: z.object({
    caption: z.string()
      .max(2200, 'Caption must be at most 2200 characters')
      .optional(),
    content_text: z.string()
      .max(10000, 'Content must be at most 10000 characters')
      .optional(),
    hashtags: z.array(z.string().regex(/^[a-zA-Z0-9_]+$/, 'Invalid hashtag format'))
      .max(30, 'Maximum 30 hashtags allowed')
      .optional(),
    location: z.string()
      .max(100, 'Location must be at most 100 characters')
      .optional(),
    is_premium: z.boolean().optional(),
    pay_per_post_price: z.number()
      .min(0.01, 'Price must be at least £0.01')
      .max(1000, 'Price must be at most £1000')
      .optional(),
    scheduled_at: z.string()
      .datetime()
      .optional(),
  }),

  // Message schemas
  messageContent: z.object({
    content: z.string()
      .min(1, 'Message cannot be empty')
      .max(2000, 'Message must be at most 2000 characters'),
    conversation_id: z.string().uuid('Invalid conversation ID'),
    attachments: z.array(z.object({
      url: z.string().url('Invalid attachment URL'),
      type: z.enum(['image', 'video', 'document']),
      size: z.number().max(50 * 1024 * 1024, 'File size must be less than 50MB'),
    })).max(10, 'Maximum 10 attachments allowed').optional(),
  }),

  // Financial transaction schemas
  tipTransaction: z.object({
    recipient_id: z.string().uuid('Invalid recipient ID'),
    amount: z.number()
      .min(0.01, 'Tip amount must be at least £0.01')
      .max(1000, 'Tip amount must be at most £1000'),
    message: z.string()
      .max(200, 'Tip message must be at most 200 characters')
      .optional(),
    post_id: z.string().uuid('Invalid post ID').optional(),
  }),

  subscriptionTransaction: z.object({
    creator_id: z.string().uuid('Invalid creator ID'),
    plan_type: z.enum(['monthly', 'yearly']),
    amount: z.number()
      .min(1, 'Subscription amount must be at least £1')
      .max(500, 'Subscription amount must be at most £500'),
  }),

  // File upload schemas
  fileUpload: z.object({
    filename: z.string()
      .min(1, 'Filename is required')
      .max(255, 'Filename must be at most 255 characters')
      .regex(/^[a-zA-Z0-9\-_.\s]+$/, 'Filename contains invalid characters'),
    mimetype: z.string()
      .refine((mime) => {
        const allowedTypes = [
          'image/jpeg', 'image/png', 'image/webp', 'image/gif',
          'video/mp4', 'video/quicktime', 'video/x-msvideo',
          'application/pdf', 'text/plain'
        ];
        return allowedTypes.includes(mime);
      }, 'File type not allowed'),
    size: z.number()
      .max(100 * 1024 * 1024, 'File size must be less than 100MB'),
  }),

  // Admin schemas
  adminAction: z.object({
    action_type: z.enum(['approve', 'reject', 'ban', 'unban', 'delete', 'feature']),
    target_id: z.string().uuid('Invalid target ID'),
    reason: z.string()
      .max(500, 'Reason must be at most 500 characters')
      .optional(),
    notes: z.string()
      .max(1000, 'Notes must be at most 1000 characters')
      .optional(),
  }),

  // Search schemas
  searchQuery: z.object({
    query: z.string()
      .min(1, 'Search query is required')
      .max(100, 'Search query must be at most 100 characters')
      .regex(/^[a-zA-Z0-9\s\-_#@.]+$/, 'Search query contains invalid characters'),
    type: z.enum(['users', 'posts', 'hashtags', 'all']).optional(),
    location: z.string()
      .max(100, 'Location filter must be at most 100 characters')
      .optional(),
  }),

  // Report schemas
  contentReport: z.object({
    target_type: z.enum(['post', 'message', 'profile', 'comment']),
    target_id: z.string().uuid('Invalid target ID'),
    reason: z.enum([
      'spam', 'harassment', 'inappropriate_content', 'copyright_infringement',
      'fake_account', 'violence', 'hate_speech', 'nudity', 'other'
    ]),
    description: z.string()
      .max(500, 'Description must be at most 500 characters')
      .optional(),
  }),
};

// Input sanitization functions
export class InputSanitizer {
  /**
   * Sanitize HTML content to prevent XSS attacks
   */
  static sanitizeHTML(input: string): string {
    if (typeof window !== 'undefined') {
      return DOMPurify.sanitize(input, {
        ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li'],
        ALLOWED_ATTR: ['href', 'target', 'rel'],
        ALLOW_DATA_ATTR: false,
      });
    }
    // Server-side sanitization fallback
    return input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                .replace(/<[^>]*>/g, '');
  }

  /**
   * Sanitize plain text content
   */
  static sanitizeText(input: string): string {
    return validator.escape(input.trim());
  }

  /**
   * Sanitize and validate URLs
   */
  static sanitizeURL(input: string): string | null {
    const trimmed = input.trim();
    if (!validator.isURL(trimmed, { require_protocol: true })) {
      return null;
    }
    // Block dangerous protocols
    const url = new URL(trimmed);
    const allowedProtocols = ['http:', 'https:'];
    if (!allowedProtocols.includes(url.protocol)) {
      return null;
    }
    return trimmed;
  }

  /**
   * Sanitize filename for secure file uploads
   */
  static sanitizeFilename(input: string): string {
    return input
      .replace(/[^a-zA-Z0-9\-_.\s]/g, '') // Remove invalid characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .substring(0, 255); // Limit length
  }

  /**
   * Remove SQL injection patterns
   */
  static sanitizeSQL(input: string): string {
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
      /(--|\*|;|'|"|`)/g,
      /(\b(OR|AND)\s+\d+\s*(=|<|>)\s*\d+)/gi,
    ];
    
    let sanitized = input;
    sqlPatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '');
    });
    
    return sanitized.trim();
  }

  /**
   * Sanitize hashtags
   */
  static sanitizeHashtags(hashtags: string[]): string[] {
    return hashtags
      .map(tag => tag.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())
      .filter(tag => tag.length > 0 && tag.length <= 30)
      .slice(0, 30); // Limit to 30 hashtags
  }

  /**
   * Sanitize user mentions
   */
  static sanitizeMentions(content: string): string {
    return content.replace(/@([a-zA-Z0-9_]+)/g, (match, username) => {
      if (username.length > 30) return '@invalid';
      return `@${username.replace(/[^a-zA-Z0-9_]/g, '')}`;
    });
  }

  /**
   * Remove potential XSS payloads
   */
  static removeXSSPayloads(input: string): string {
    const xssPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /<\s*\/?\s*(script|object|embed|link|style|meta|base)\b[^>]*>/gi,
      /expression\s*\(/gi,
      /url\s*\(/gi,
    ];

    let sanitized = input;
    xssPatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '');
    });

    return sanitized;
  }

  /**
   * Validate and sanitize email addresses
   */
  static sanitizeEmail(email: string): string | null {
    const trimmed = email.trim().toLowerCase();
    if (!validator.isEmail(trimmed)) {
      return null;
    }
    return validator.normalizeEmail(trimmed) || null;
  }

  /**
   * Sanitize phone numbers
   */
  static sanitizePhoneNumber(phone: string): string | null {
    const cleaned = phone.replace(/[^\d+\-\s()]/g, '');
    if (!validator.isMobilePhone(cleaned)) {
      return null;
    }
    return cleaned;
  }
}

// Content validation functions
export class ContentValidator {
  /**
   * Check for spam patterns in content
   */
  static isSpam(content: string): boolean {
    const spamPatterns = [
      /(.)\1{10,}/i, // Repeated characters
      /http[s]?:\/\/[^\s]{4,}/gi, // Multiple URLs
      /(buy now|click here|limited time|act fast|make money|get rich)/gi,
      /(.{1,10})\1{5,}/i, // Repeated phrases
    ];

    return spamPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Check for inappropriate content
   */
  static hasInappropriateContent(content: string): boolean {
    const inappropriatePatterns: RegExp[] = [
      // Add patterns for inappropriate content detection
      // This would typically use a more sophisticated content moderation service
      // Placeholder patterns for common inappropriate content
      /\b(spam|scam|fraud)\b/gi,
    ];

    return inappropriatePatterns.some(pattern => pattern.test(content.toLowerCase()));
  }

  /**
   * Validate content length and structure
   */
  static validateContentStructure(content: string, maxLength: number = 10000): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (content.length > maxLength) {
      errors.push(`Content exceeds maximum length of ${maxLength} characters`);
    }

    if (this.isSpam(content)) {
      errors.push('Content appears to be spam');
    }

    if (this.hasInappropriateContent(content)) {
      errors.push('Content contains inappropriate material');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

export default ValidationSchemas;
