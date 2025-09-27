import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

/**
 * Comprehensive XSS Prevention Service
 * Protects against Cross-Site Scripting attacks
 */
export class XSSPrevention {
  private static domPurify: typeof DOMPurify;

  /**
   * Initialize DOMPurify for server-side use
   */
  private static initializeDOMPurify() {
    if (!this.domPurify) {
      if (typeof window !== 'undefined') {
        // Client-side
        this.domPurify = DOMPurify;
      } else {
        // Server-side
        const { window } = new JSDOM('');
        this.domPurify = DOMPurify(window as any);
      }
    }
    return this.domPurify;
  }

  /**
   * Sanitize HTML content with strict rules
   */
  static sanitizeHTML(html: string, options?: {
    allowedTags?: string[];
    allowedAttributes?: string[];
    stripIgnoreTag?: boolean;
  }): string {
    const purify = this.initializeDOMPurify();
    
    const defaultConfig = {
      ALLOWED_TAGS: options?.allowedTags || [
        'p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'
      ],
      ALLOWED_ATTR: options?.allowedAttributes || ['href', 'title', 'alt'],
      ALLOW_DATA_ATTR: false,
      ALLOW_UNKNOWN_PROTOCOLS: false,
      RETURN_DOM: false,
      RETURN_DOM_FRAGMENT: false,
      RETURN_DOM_IMPORT: false,
      SANITIZE_DOM: true,
      KEEP_CONTENT: !options?.stripIgnoreTag,
    };

    return purify.sanitize(html, defaultConfig);
  }

  /**
   * Sanitize user-generated content for display
   */
  static sanitizeUserContent(content: string): string {
    const purify = this.initializeDOMPurify();
    
    return purify.sanitize(content, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u'],
      ALLOWED_ATTR: [],
      ALLOW_DATA_ATTR: false,
      SANITIZE_DOM: true,
    });
  }

  /**
   * Sanitize rich text editor content
   */
  static sanitizeRichText(content: string): string {
    const purify = this.initializeDOMPurify();
    
    return purify.sanitize(content, {
      ALLOWED_TAGS: [
        'p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li', 
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre'
      ],
      ALLOWED_ATTR: ['href', 'title', 'alt', 'target', 'rel'],
      ALLOW_DATA_ATTR: false,
      SANITIZE_DOM: true,
    });
  }

  /**
   * Remove all HTML tags and return plain text
   */
  static stripHTML(html: string): string {
    const purify = this.initializeDOMPurify();
    return purify.sanitize(html, { ALLOWED_TAGS: [], KEEP_CONTENT: true });
  }

  /**
   * Escape HTML entities in plain text
   */
  static escapeHTML(text: string): string {
    const entityMap: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
      '`': '&#x60;',
      '=': '&#x3D;'
    };

    return text.replace(/[&<>"'`=\/]/g, (char) => entityMap[char]);
  }

  /**
   * Unescape HTML entities
   */
  static unescapeHTML(text: string): string {
    const entityMap: Record<string, string> = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#39;': "'",
      '&#x2F;': '/',
      '&#x60;': '`',
      '&#x3D;': '='
    };

    return text.replace(/&(?:amp|lt|gt|quot|#39|#x2F|#x60|#x3D);/g, (entity) => entityMap[entity]);
  }

  /**
   * Validate and sanitize URLs to prevent XSS
   */
  static sanitizeURL(url: string): string | null {
    try {
      // Remove whitespace and control characters
      const cleaned = url.trim().replace(/[\x00-\x1F\x7F]/g, '');
      
      // Block dangerous protocols
      const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:', 'about:'];
      const lowerUrl = cleaned.toLowerCase();
      
      for (const protocol of dangerousProtocols) {
        if (lowerUrl.startsWith(protocol)) {
          return null;
        }
      }

      // Validate URL structure
      const urlObj = new URL(cleaned);
      
      // Only allow http, https, mailto protocols
      if (!['http:', 'https:', 'mailto:'].includes(urlObj.protocol)) {
        return null;
      }

      return urlObj.toString();
    } catch {
      return null;
    }
  }

  /**
   * Detect potential XSS patterns
   */
  static detectXSS(content: string): {
    isXSS: boolean;
    patterns: string[];
    riskLevel: 'low' | 'medium' | 'high';
  } {
    const xssPatterns = [
      { pattern: /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, risk: 'high', name: 'Script tag' },
      { pattern: /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, risk: 'high', name: 'Iframe tag' },
      { pattern: /javascript:/gi, risk: 'high', name: 'JavaScript protocol' },
      { pattern: /on\w+\s*=/gi, risk: 'high', name: 'Event handler' },
      { pattern: /expression\s*\(/gi, risk: 'medium', name: 'CSS expression' },
      { pattern: /url\s*\(/gi, risk: 'medium', name: 'CSS url()' },
      { pattern: /<\s*\/?\s*(object|embed|link|style|meta|base)\b[^>]*>/gi, risk: 'medium', name: 'Dangerous HTML tag' },
      { pattern: /data:text\/html/gi, risk: 'high', name: 'Data URI HTML' },
      { pattern: /vbscript:/gi, risk: 'high', name: 'VBScript protocol' },
      { pattern: /&#x[\da-f]*;?/gi, risk: 'low', name: 'Hex entity encoding' },
    ];

    const detectedPatterns: string[] = [];
    let highestRisk: 'low' | 'medium' | 'high' = 'low';

    for (const { pattern, risk, name } of xssPatterns) {
      if (pattern.test(content)) {
        detectedPatterns.push(name);
        if (risk === 'high' || (risk === 'medium' && highestRisk === 'low')) {
          highestRisk = risk as 'high' | 'medium';
        }
      }
    }

    return {
      isXSS: detectedPatterns.length > 0,
      patterns: detectedPatterns,
      riskLevel: highestRisk,
    };
  }

  /**
   * Generate Content Security Policy headers
   */
  static generateCSP(): string {
    const policies = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://js.stripe.com https://checkout.stripe.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https: http:",
      "media-src 'self' blob: https:",
      "connect-src 'self' https://api.stripe.com https://*.supabase.co wss://*.supabase.co",
      "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests"
    ];

    return policies.join('; ');
  }

  /**
   * Sanitize attributes for HTML elements
   */
  static sanitizeAttributes(attributes: Record<string, string>): Record<string, string> {
    const sanitized: Record<string, string> = {};
    const allowedAttributes = ['href', 'title', 'alt', 'target', 'rel', 'class', 'id'];

    for (const [key, value] of Object.entries(attributes)) {
      if (allowedAttributes.includes(key.toLowerCase())) {
        // Sanitize attribute values
        if (key.toLowerCase() === 'href') {
          const sanitizedUrl = this.sanitizeURL(value);
          if (sanitizedUrl) {
            sanitized[key] = sanitizedUrl;
          }
        } else {
          sanitized[key] = this.escapeHTML(value);
        }
      }
    }

    return sanitized;
  }

  /**
   * Create safe innerHTML replacement
   */
  static safeSetInnerHTML(element: Element, content: string): void {
    if (typeof window !== 'undefined') {
      const sanitized = this.sanitizeHTML(content);
      element.innerHTML = sanitized;
    }
  }
}

/**
 * React component prop sanitization
 */
export function sanitizeProps<T extends Record<string, any>>(props: T): T {
  const sanitized: any = { ...props };

  for (const [key, value] of Object.entries(sanitized)) {
    if (typeof value === 'string') {
      // Sanitize string props that might contain HTML
      if (key.toLowerCase().includes('html') || value.includes('<')) {
        sanitized[key] = XSSPrevention.sanitizeHTML(value);
      } else {
        sanitized[key] = XSSPrevention.escapeHTML(value);
      }
    }
  }

  return sanitized as T;
}

export default XSSPrevention;
