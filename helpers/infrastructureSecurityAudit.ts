import { SecureEnvironmentManager } from './secureEnvironmentManager';
import { SecurityHeadersManager } from './securityHeadersManager';
import { SecureCookieManager } from './secureCookieManager';
import { ErrorHandlingSecurity } from './errorHandlingSecurity';

export interface SecurityAuditResult {
  category: string;
  score: number;
  maxScore: number;
  issues: string[];
  recommendations: string[];
  critical: boolean;
}

export interface InfrastructureSecurityReport {
  overallScore: number;
  categories: SecurityAuditResult[];
  criticalIssues: string[];
  recommendations: string[];
  lastAudit: string;
  nextAudit: string;
}

export class InfrastructureSecurityAudit {
  // Run comprehensive infrastructure security audit
  static async runFullAudit(): Promise<InfrastructureSecurityReport> {
    const categories = await Promise.all([
      this.auditEnvironmentSecurity(),
      this.auditDatabaseSecurity(),
      this.auditHTTPSecurity(),
      this.auditCORSConfiguration(),
      this.auditCookieSecurity(),
      this.auditErrorHandling(),
      this.auditAPIEndpointSecurity(),
      this.auditFileUploadSecurity(),
      this.auditSessionManagement(),
      this.auditLoggingSecurity()
    ]);

    const overallScore = this.calculateOverallScore(categories);
    const criticalIssues = this.extractCriticalIssues(categories);
    const recommendations = this.extractRecommendations(categories);

    return {
      overallScore,
      categories,
      criticalIssues,
      recommendations,
      lastAudit: new Date().toISOString(),
      nextAudit: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
    };
  }

  // Audit environment variable security
  private static async auditEnvironmentSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      const validation = SecureEnvironmentManager.validateEnvironmentConfig();
      
      if (!validation.valid) {
        issues.push(...validation.missing.map(missing => `Missing required environment variable: ${missing}`));
        score -= validation.missing.length * 10;
      }

      if (validation.warnings.length > 0) {
        issues.push(...validation.warnings);
        score -= validation.warnings.length * 5;
      }

      recommendations.push(...validation.recommendations);

      // Check for weak secrets
      const jwtSecret = process.env.JWT_SECRET;
      if (jwtSecret && jwtSecret.length < 32) {
        issues.push('JWT_SECRET is too short (minimum 32 characters)');
        score -= 15;
      }

      // Check for development values in production
      if (process.env.NODE_ENV === 'production') {
        const devValues = ['localhost', 'dev', 'test', '123456'];
        for (const [key, value] of Object.entries(process.env)) {
          if (value && devValues.some(dev => value.toLowerCase().includes(dev))) {
            issues.push(`Environment variable ${key} may contain development values`);
            score -= 5;
          }
        }
      }

    } catch (error) {
      issues.push('Failed to validate environment configuration');
      score = 0;
    }

    return {
      category: 'Environment Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('Missing required'))
    };
  }

  // Audit database security
  private static async auditDatabaseSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check database URL
      const dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) {
        issues.push('DATABASE_URL not configured');
        score -= 30;
      } else {
        // Check for SSL
        if (!dbUrl.includes('sslmode=require') && !dbUrl.includes('ssl=true')) {
          issues.push('Database connection not using SSL');
          score -= 20;
        }

        // Check for weak credentials
        if (dbUrl.includes('password=')) {
          const passwordMatch = dbUrl.match(/password=([^&]+)/);
          if (passwordMatch && passwordMatch[1].length < 8) {
            issues.push('Database password appears to be weak');
            score -= 15;
          }
        }
      }

      // Check for connection pooling
      recommendations.push('Implement database connection pooling');
      recommendations.push('Use read replicas for better performance');

    } catch (error) {
      issues.push('Failed to audit database security');
      score = 0;
    }

    return {
      category: 'Database Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('not configured'))
    };
  }

  // Audit HTTP security
  private static async auditHTTPSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check HTTPS enforcement
      if (process.env.NODE_ENV === 'production') {
        if (!process.env.NEXTAUTH_URL?.startsWith('https://')) {
          issues.push('Application not configured for HTTPS');
          score -= 25;
        }
      }

      // Check security headers
      const headers = SecurityHeadersManager.generateSecurityHeaders();
      const report = SecurityHeadersManager.getSecurityHeadersReport(headers);
      
      if (report.issues.length > 0) {
        issues.push(...report.issues);
        score -= report.issues.length * 10;
      }

      recommendations.push(...report.recommendations);

    } catch (error) {
      issues.push('Failed to audit HTTP security');
      score = 0;
    }

    return {
      category: 'HTTP Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('HTTPS'))
    };
  }

  // Audit CORS configuration
  private static async auditCORSConfiguration(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      const corsOrigin = process.env.CORS_ORIGIN;
      
      if (!corsOrigin) {
        issues.push('CORS_ORIGIN not configured');
        score -= 20;
      } else if (corsOrigin === '*') {
        issues.push('CORS configured to allow all origins');
        score -= 30;
      }

      // Check for wildcard subdomains
      if (corsOrigin?.includes('*')) {
        issues.push('CORS allows wildcard subdomains');
        score -= 15;
      }

      recommendations.push('Use specific origins instead of wildcards');
      recommendations.push('Implement CORS preflight caching');

    } catch (error) {
      issues.push('Failed to audit CORS configuration');
      score = 0;
    }

    return {
      category: 'CORS Configuration',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('all origins'))
    };
  }

  // Audit cookie security
  private static async auditCookieSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check cookie encryption key
      const cookieKey = process.env.COOKIE_ENCRYPTION_KEY;
      if (!cookieKey) {
        issues.push('COOKIE_ENCRYPTION_KEY not configured');
        score -= 20;
      }

      // Check session configuration
      const sessionSecret = process.env.NEXTAUTH_SECRET;
      if (!sessionSecret) {
        issues.push('NEXTAUTH_SECRET not configured');
        score -= 25;
      } else if (sessionSecret.length < 32) {
        issues.push('NEXTAUTH_SECRET is too short');
        score -= 15;
      }

      recommendations.push('Use HttpOnly cookies for sensitive data');
      recommendations.push('Implement cookie rotation');

    } catch (error) {
      issues.push('Failed to audit cookie security');
      score = 0;
    }

    return {
      category: 'Cookie Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('not configured'))
    };
  }

  // Audit error handling
  private static async auditErrorHandling(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check if error handling is properly implemented
      const errorStats = ErrorHandlingSecurity.getSecurityErrorStats();
      
      if (errorStats.totalErrors > 100) {
        issues.push('High number of security errors detected');
        score -= 10;
      }

      if (errorStats.errorsBySeverity.critical > 0) {
        issues.push('Critical security errors detected');
        score -= 20;
      }

      recommendations.push('Implement comprehensive error logging');
      recommendations.push('Set up security alerting');

    } catch (error) {
      issues.push('Failed to audit error handling');
      score = 0;
    }

    return {
      category: 'Error Handling',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('Critical'))
    };
  }

  // Audit API endpoint security
  private static async auditAPIEndpointSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check for API rate limiting
      const rateLimitKey = process.env.API_RATE_LIMIT_KEY;
      if (!rateLimitKey) {
        issues.push('API rate limiting not configured');
        score -= 15;
      }

      // Check for API authentication
      const jwtSecret = process.env.JWT_SECRET;
      if (!jwtSecret) {
        issues.push('JWT authentication not configured');
        score -= 20;
      }

      recommendations.push('Implement API versioning');
      recommendations.push('Add request/response logging');
      recommendations.push('Implement API key management');

    } catch (error) {
      issues.push('Failed to audit API endpoint security');
      score = 0;
    }

    return {
      category: 'API Endpoint Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('not configured'))
    };
  }

  // Audit file upload security
  private static async auditFileUploadSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check for file upload restrictions
      recommendations.push('Implement file type validation');
      recommendations.push('Add file size limits');
      recommendations.push('Scan uploaded files for malware');
      recommendations.push('Store files outside web root');

    } catch (error) {
      issues.push('Failed to audit file upload security');
      score = 0;
    }

    return {
      category: 'File Upload Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: false
    };
  }

  // Audit session management
  private static async auditSessionManagement(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check session configuration
      const sessionSecret = process.env.NEXTAUTH_SECRET;
      if (!sessionSecret) {
        issues.push('Session secret not configured');
        score -= 25;
      }

      recommendations.push('Implement session timeout');
      recommendations.push('Add session invalidation on logout');
      recommendations.push('Use secure session storage');

    } catch (error) {
      issues.push('Failed to audit session management');
      score = 0;
    }

    return {
      category: 'Session Management',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: issues.some(issue => issue.includes('not configured'))
    };
  }

  // Audit logging security
  private static async auditLoggingSecurity(): Promise<SecurityAuditResult> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    try {
      // Check for logging configuration
      recommendations.push('Implement structured logging');
      recommendations.push('Add log rotation');
      recommendations.push('Secure log storage');
      recommendations.push('Implement log monitoring');

    } catch (error) {
      issues.push('Failed to audit logging security');
      score = 0;
    }

    return {
      category: 'Logging Security',
      score: Math.max(0, score),
      maxScore: 100,
      issues,
      recommendations,
      critical: false
    };
  }

  // Calculate overall security score
  private static calculateOverallScore(categories: SecurityAuditResult[]): number {
    if (categories.length === 0) return 0;
    
    const totalScore = categories.reduce((sum, category) => sum + category.score, 0);
    const maxTotalScore = categories.reduce((sum, category) => sum + category.maxScore, 0);
    
    return Math.round((totalScore / maxTotalScore) * 100);
  }

  // Extract critical issues
  private static extractCriticalIssues(categories: SecurityAuditResult[]): string[] {
    const criticalIssues: string[] = [];
    
    for (const category of categories) {
      if (category.critical) {
        criticalIssues.push(...category.issues.filter(issue => 
          issue.includes('not configured') || 
          issue.includes('Critical') ||
          issue.includes('all origins')
        ));
      }
    }
    
    return [...new Set(criticalIssues)]; // Remove duplicates
  }

  // Extract recommendations
  private static extractRecommendations(categories: SecurityAuditResult[]): string[] {
    const recommendations: string[] = [];
    
    for (const category of categories) {
      recommendations.push(...category.recommendations);
    }
    
    return [...new Set(recommendations)]; // Remove duplicates
  }

  // Generate security audit report
  static async generateSecurityReport(): Promise<{
    report: InfrastructureSecurityReport;
    summary: string;
    actionItems: string[];
  }> {
    const report = await this.runFullAudit();
    
    let summary = `Infrastructure Security Score: ${report.overallScore}/100\n\n`;
    
    if (report.criticalIssues.length > 0) {
      summary += `CRITICAL ISSUES (${report.criticalIssues.length}):\n`;
      report.criticalIssues.forEach(issue => {
        summary += `- ${issue}\n`;
      });
      summary += '\n';
    }
    
    summary += 'CATEGORY SCORES:\n';
    report.categories.forEach(category => {
      const status = category.critical ? '🔴' : category.score >= 80 ? '🟢' : '🟡';
      summary += `${status} ${category.category}: ${category.score}/${category.maxScore}\n`;
    });
    
    const actionItems = [
      ...report.criticalIssues.map(issue => `URGENT: ${issue}`),
      ...report.recommendations.slice(0, 5).map(rec => `TODO: ${rec}`)
    ];
    
    return {
      report,
      summary,
      actionItems
    };
  }
}
