import crypto from 'crypto';

export class PasswordHashing {
  private static readonly SALT_LENGTH = 32; // 256 bits
  private static readonly HASH_LENGTH = 64; // 512 bits
  private static readonly ITERATIONS = 100000; // PBKDF2 iterations

  // Hash password using Argon2 (simulated with PBKDF2 for compatibility)
  static async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(this.SALT_LENGTH);
    const hash = crypto.pbkdf2Sync(password, salt, this.ITERATIONS, this.HASH_LENGTH, 'sha512');
    
    // Combine salt and hash
    const combined = Buffer.concat([salt, hash]);
    return combined.toString('base64');
  }

  // Verify password against hash
  static async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    try {
      const combined = Buffer.from(hashedPassword, 'base64');
      const salt = combined.slice(0, this.SALT_LENGTH);
      const hash = combined.slice(this.SALT_LENGTH);
      
      const newHash = crypto.pbkdf2Sync(password, salt, this.ITERATIONS, this.HASH_LENGTH, 'sha512');
      
      return crypto.timingSafeEqual(hash, newHash);
    } catch (error) {
      return false;
    }
  }

  // Generate secure random password
  static generateSecurePassword(length: number = 16): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    
    for (let i = 0; i < length; i++) {
      const randomIndex = crypto.randomInt(0, charset.length);
      password += charset[randomIndex];
    }
    
    return password;
  }

  // Check password strength
  static checkPasswordStrength(password: string): {
    score: number;
    feedback: string[];
    isStrong: boolean;
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length check
    if (password.length >= 8) {
      score += 1;
    } else {
      feedback.push('Password should be at least 8 characters long');
    }

    if (password.length >= 12) {
      score += 1;
    }

    // Character variety checks
    if (/[a-z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Password should contain lowercase letters');
    }

    if (/[A-Z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Password should contain uppercase letters');
    }

    if (/[0-9]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Password should contain numbers');
    }

    if (/[^A-Za-z0-9]/.test(password)) {
      score += 1;
    } else {
      feedback.push('Password should contain special characters');
    }

    // Common patterns check
    if (this.hasCommonPatterns(password)) {
      score -= 1;
      feedback.push('Password contains common patterns');
    }

    // Dictionary check
    if (this.isInDictionary(password)) {
      score -= 1;
      feedback.push('Password is too common');
    }

    return {
      score: Math.max(0, score),
      feedback,
      isStrong: score >= 4
    };
  }

  // Check for common patterns
  private static hasCommonPatterns(password: string): boolean {
    const commonPatterns = [
      /123456/,
      /password/i,
      /qwerty/i,
      /abc123/i,
      /admin/i,
      /letmein/i,
      /welcome/i,
      /monkey/i,
      /dragon/i,
      /master/i
    ];

    return commonPatterns.some(pattern => pattern.test(password));
  }

  // Simple dictionary check
  private static isInDictionary(password: string): boolean {
    const commonWords = [
      'password', '123456', 'password123', 'admin', 'qwerty',
      'abc123', 'letmein', 'welcome', 'monkey', 'dragon',
      'master', 'hello', 'login', 'princess', 'football'
    ];

    return commonWords.includes(password.toLowerCase());
  }

  // Hash API key
  static hashApiKey(apiKey: string): string {
    return crypto.createHash('sha256').update(apiKey).digest('hex');
  }

  // Generate API key
  static generateApiKey(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  // Verify API key
  static verifyApiKey(apiKey: string, hashedApiKey: string): boolean {
    const hashed = this.hashApiKey(apiKey);
    return crypto.timingSafeEqual(Buffer.from(hashed, 'hex'), Buffer.from(hashedApiKey, 'hex'));
  }

  // Rotate password (for security updates)
  static async rotatePassword(oldPassword: string, newPassword: string, oldHash: string): Promise<{
    success: boolean;
    newHash?: string;
    message: string;
  }> {
    // Verify old password
    const isOldPasswordValid = await this.verifyPassword(oldPassword, oldHash);
    if (!isOldPasswordValid) {
      return {
        success: false,
        message: 'Current password is incorrect'
      };
    }

    // Check if new password is different
    if (oldPassword === newPassword) {
      return {
        success: false,
        message: 'New password must be different from current password'
      };
    }

    // Check new password strength
    const strength = this.checkPasswordStrength(newPassword);
    if (!strength.isStrong) {
      return {
        success: false,
        message: `New password is not strong enough: ${strength.feedback.join(', ')}`
      };
    }

    // Hash new password
    const newHash = await this.hashPassword(newPassword);
    
    return {
      success: true,
      newHash,
      message: 'Password updated successfully'
    };
  }
}
