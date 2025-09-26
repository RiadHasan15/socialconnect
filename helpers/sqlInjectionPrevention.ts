/**
 * SQL Injection Prevention Service
 * Protects against SQL injection attacks in database queries
 */
export class SQLInjectionPrevention {
  /**
   * SQL injection patterns to detect and block
   */
  private static readonly SQL_INJECTION_PATTERNS = [
    // Union-based attacks
    /(\bUNION\b.*\bSELECT\b)/gi,
    
    // Boolean-based blind attacks
    /(\bOR\b.*\b=\b.*\bOR\b)/gi,
    /(\bAND\b.*\b=\b.*\bAND\b)/gi,
    /(1\s*=\s*1|0\s*=\s*0)/gi,
    /(true|false)\s*(=|<>|!=)\s*(true|false)/gi,
    
    // Time-based blind attacks
    /(\bWAITFOR\s+DELAY\b|\bSLEEP\s*\(|\bBENCHMARK\s*\()/gi,
    
    // Error-based attacks
    /(\bCAST\s*\(.*\bAS\b|\bCONVERT\s*\()/gi,
    
    // Stacked queries
    /(;\s*(DROP|DELETE|UPDATE|INSERT|CREATE|ALTER|EXEC|EXECUTE)\b)/gi,
    
    // Information schema attacks
    /(\bINFORMATION_SCHEMA\b|\bSYS\.\b)/gi,
    
    // Comment-based attacks
    /(--|\*\/|\*\*|#)/g,
    
    // String concatenation attacks
    /(\bCONCAT\s*\(|\|\||&)/gi,
    
    // Subquery attacks
    /(\bSELECT\b.*\bFROM\b.*\bWHERE\b.*\bIN\s*\(\s*SELECT\b)/gi,
    
    // Database function attacks
    /(\bLOAD_FILE\s*\(|\bINTO\s+OUTFILE\b|\bINTO\s+DUMPFILE\b)/gi,
    
    // Administrative commands
    /(\bSHUTDOWN\b|\bDROP\s+DATABASE\b|\bCREATE\s+USER\b)/gi,
  ];

  /**
   * Keywords that should never appear in user input
   */
  private static readonly DANGEROUS_SQL_KEYWORDS = [
    'DROP', 'DELETE', 'TRUNCATE', 'ALTER', 'CREATE', 'EXEC', 'EXECUTE',
    'SHUTDOWN', 'GRANT', 'REVOKE', 'SHOW', 'DESCRIBE', 'EXPLAIN',
    'LOAD_FILE', 'INTO OUTFILE', 'INTO DUMPFILE', 'SYSTEM', 'EVAL'
  ];

  /**
   * Detect potential SQL injection in input
   */
  static detectSQLInjection(input: string): {
    isSQLInjection: boolean;
    patterns: string[];
    riskLevel: 'low' | 'medium' | 'high';
    blockedKeywords: string[];
  } {
    const detectedPatterns: string[] = [];
    const blockedKeywords: string[] = [];
    let riskLevel: 'low' | 'medium' | 'high' = 'low';

    // Check for dangerous patterns
    for (const pattern of this.SQL_INJECTION_PATTERNS) {
      const matches = input.match(pattern);
      if (matches) {
        detectedPatterns.push(matches[0]);
        riskLevel = 'high';
      }
    }

    // Check for dangerous keywords
    const upperInput = input.toUpperCase();
    for (const keyword of this.DANGEROUS_SQL_KEYWORDS) {
      if (upperInput.includes(keyword)) {
        blockedKeywords.push(keyword);
        if (riskLevel !== 'high') {
          riskLevel = 'medium';
        }
      }
    }

    // Check for basic SQL structure indicators
    const basicSQLPatterns = [
      /SELECT\s+.*\s+FROM/gi,
      /INSERT\s+INTO/gi,
      /UPDATE\s+.*\s+SET/gi,
      /WHERE\s+.*\s*=/gi,
    ];

    for (const pattern of basicSQLPatterns) {
      if (pattern.test(input) && riskLevel === 'low') {
        riskLevel = 'medium';
        detectedPatterns.push('Basic SQL structure detected');
      }
    }

    return {
      isSQLInjection: detectedPatterns.length > 0 || blockedKeywords.length > 0,
      patterns: detectedPatterns,
      riskLevel,
      blockedKeywords,
    };
  }

  /**
   * Sanitize input to prevent SQL injection
   */
  static sanitizeInput(input: string): string {
    let sanitized = input;

    // Remove SQL injection patterns
    for (const pattern of this.SQL_INJECTION_PATTERNS) {
      sanitized = sanitized.replace(pattern, '');
    }

    // Remove dangerous keywords (case-insensitive)
    for (const keyword of this.DANGEROUS_SQL_KEYWORDS) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      sanitized = sanitized.replace(regex, '');
    }

    // Remove common SQL injection characters
    sanitized = sanitized
      .replace(/['";\\]/g, '') // Remove quotes and backslashes
      .replace(/--/g, '') // Remove SQL comments
      .replace(/\/\*.*?\*\//g, '') // Remove block comments
      .replace(/#/g, '') // Remove hash comments
      .trim();

    return sanitized;
  }

  /**
   * Escape special characters for safe SQL usage
   */
  static escapeSQL(input: string): string {
    return input
      .replace(/\\/g, '\\\\') // Escape backslashes
      .replace(/'/g, "''") // Escape single quotes
      .replace(/"/g, '""') // Escape double quotes
      .replace(/\x00/g, '\\0') // Escape null bytes
      .replace(/\n/g, '\\n') // Escape newlines
      .replace(/\r/g, '\\r') // Escape carriage returns
      .replace(/\x1a/g, '\\Z'); // Escape Ctrl+Z
  }

  /**
   * Validate that input is safe for SQL queries
   */
  static validateSQLSafety(input: string): {
    isSafe: boolean;
    reason?: string;
    sanitizedInput?: string;
  } {
    const detection = this.detectSQLInjection(input);

    if (detection.isSQLInjection) {
      return {
        isSafe: false,
        reason: `SQL injection detected: ${detection.patterns.join(', ')}${
          detection.blockedKeywords.length > 0 
            ? ` | Blocked keywords: ${detection.blockedKeywords.join(', ')}` 
            : ''
        }`,
      };
    }

    // Additional safety checks
    const suspiciousCharacters = /[<>{}[\]|\\^~`]/g;
    if (suspiciousCharacters.test(input)) {
      return {
        isSafe: false,
        reason: 'Contains suspicious characters that could be used in attacks',
      };
    }

    return {
      isSafe: true,
      sanitizedInput: this.sanitizeInput(input),
    };
  }

  /**
   * Generate parameterized query placeholder
   */
  static generatePlaceholder(index: number): string {
    return `$${index}`;
  }

  /**
   * Validate parameters for parameterized queries
   */
  static validateParameters(params: any[]): {
    isValid: boolean;
    errors: string[];
    sanitizedParams: any[];
  } {
    const errors: string[] = [];
    const sanitizedParams: any[] = [];

    for (let i = 0; i < params.length; i++) {
      const param = params[i];

      if (typeof param === 'string') {
        const validation = this.validateSQLSafety(param);
        if (!validation.isSafe) {
          errors.push(`Parameter ${i + 1}: ${validation.reason}`);
        } else {
          sanitizedParams.push(validation.sanitizedInput);
        }
      } else if (typeof param === 'number') {
        // Numbers are generally safe, but check for unusual values
        if (!Number.isFinite(param)) {
          errors.push(`Parameter ${i + 1}: Invalid number value`);
        } else {
          sanitizedParams.push(param);
        }
      } else if (typeof param === 'boolean') {
        sanitizedParams.push(param);
      } else if (param === null || param === undefined) {
        sanitizedParams.push(null);
      } else if (param instanceof Date) {
        sanitizedParams.push(param.toISOString());
      } else {
        errors.push(`Parameter ${i + 1}: Unsupported parameter type`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      sanitizedParams,
    };
  }

  /**
   * Secure query builder helper
   */
  static buildSecureQuery(
    baseQuery: string,
    conditions: Record<string, any> = {},
    allowedFields: string[] = []
  ): {
    query: string;
    params: any[];
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    const params: any[] = [];
    let query = baseQuery;
    let paramIndex = 1;

    // Validate base query doesn't contain dangerous patterns
    const baseQueryValidation = this.detectSQLInjection(baseQuery);
    if (baseQueryValidation.isSQLInjection) {
      errors.push('Base query contains dangerous SQL patterns');
    }

    // Build WHERE conditions safely
    const whereConditions: string[] = [];
    
    for (const [field, value] of Object.entries(conditions)) {
      // Validate field name is in allowed list
      if (allowedFields.length > 0 && !allowedFields.includes(field)) {
        errors.push(`Field '${field}' is not in allowed fields list`);
        continue;
      }

      // Validate field name doesn't contain dangerous characters
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field)) {
        errors.push(`Invalid field name: ${field}`);
        continue;
      }

      // Add parameterized condition
      whereConditions.push(`${field} = $${paramIndex}`);
      params.push(value);
      paramIndex++;
    }

    if (whereConditions.length > 0) {
      const whereClause = ` WHERE ${whereConditions.join(' AND ')}`;
      query += whereClause;
    }

    return {
      query,
      params,
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Rate limiting for SQL injection attempts
   */
  private static readonly injectionAttempts = new Map<string, {
    count: number;
    resetTime: number;
    lastAttempt: number;
  }>();

  static trackInjectionAttempt(identifier: string): {
    isBlocked: boolean;
    remainingAttempts: number;
    resetTime: number;
  } {
    const now = Date.now();
    const maxAttempts = 5;
    const windowMs = 60 * 60 * 1000; // 1 hour
    const blockDurationMs = 24 * 60 * 60 * 1000; // 24 hours

    let attempts = this.injectionAttempts.get(identifier);
    
    if (!attempts || now > attempts.resetTime) {
      attempts = {
        count: 1,
        resetTime: now + windowMs,
        lastAttempt: now,
      };
      this.injectionAttempts.set(identifier, attempts);
      
      return {
        isBlocked: false,
        remainingAttempts: maxAttempts - 1,
        resetTime: attempts.resetTime,
      };
    }

    attempts.count++;
    attempts.lastAttempt = now;

    if (attempts.count >= maxAttempts) {
      // Block for 24 hours after too many attempts
      attempts.resetTime = now + blockDurationMs;
      
      return {
        isBlocked: true,
        remainingAttempts: 0,
        resetTime: attempts.resetTime,
      };
    }

    return {
      isBlocked: false,
      remainingAttempts: maxAttempts - attempts.count,
      resetTime: attempts.resetTime,
    };
  }
}

export default SQLInjectionPrevention;
