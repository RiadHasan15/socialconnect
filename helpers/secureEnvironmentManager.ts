import { EncryptionService } from './encryptionService';
import crypto from 'crypto';

export interface SecureConfig {
  key: string;
  value: string;
  encrypted: boolean;
  environment: string;
  lastUpdated: string;
  accessLevel: 'public' | 'private' | 'secret';
}

export class SecureEnvironmentManager {
  private static readonly ENCRYPTION_KEY = process.env.ENV_ENCRYPTION_KEY || EncryptionService.generateKey();
  private static readonly CONFIG_CACHE = new Map<string, SecureConfig>();
  private static readonly ACCESS_LOG: Array<{ key: string; accessedAt: string; environment: string }> = [];

  // Encrypt sensitive environment variable
  static encryptEnvironmentVariable(key: string, value: string, environment: string = 'production'): SecureConfig {
    const encrypted = EncryptionService.encrypt(value, this.ENCRYPTION_KEY);
    
    const config: SecureConfig = {
      key,
      value: JSON.stringify(encrypted),
      encrypted: true,
      environment,
      lastUpdated: new Date().toISOString(),
      accessLevel: this.determineAccessLevel(key)
    };

    this.CONFIG_CACHE.set(`${environment}:${key}`, config);
    this.logAccess(key, environment);
    
    return config;
  }

  // Decrypt environment variable
  static decryptEnvironmentVariable(key: string, environment: string = 'production'): string | null {
    const cacheKey = `${environment}:${key}`;
    const cached = this.CONFIG_CACHE.get(cacheKey);
    
    if (cached && cached.encrypted) {
      try {
        const encrypted = JSON.parse(cached.value);
        const decrypted = EncryptionService.decrypt(encrypted, this.ENCRYPTION_KEY);
        this.logAccess(key, environment);
        return decrypted;
      } catch (error) {
        console.error(`Failed to decrypt environment variable ${key}:`, error);
        return null;
      }
    }

    // Fallback to process.env
    const value = process.env[key];
    if (value) {
      this.logAccess(key, environment);
      return value;
    }

    return null;
  }

  // Get secure configuration value
  static getSecureConfig(key: string, environment: string = 'production'): string | null {
    // Check cache first
    const cacheKey = `${environment}:${key}`;
    const cached = this.CONFIG_CACHE.get(cacheKey);
    
    if (cached) {
      if (cached.encrypted) {
        return this.decryptEnvironmentVariable(key, environment);
      } else {
        this.logAccess(key, environment);
        return cached.value;
      }
    }

    // Check environment variables
    const envValue = process.env[key];
    if (envValue) {
      // Cache the value
      const config: SecureConfig = {
        key,
        value: envValue,
        encrypted: false,
        environment,
        lastUpdated: new Date().toISOString(),
        accessLevel: this.determineAccessLevel(key)
      };
      
      this.CONFIG_CACHE.set(cacheKey, config);
      this.logAccess(key, environment);
      return envValue;
    }

    return null;
  }

  // Set secure configuration
  static setSecureConfig(
    key: string, 
    value: string, 
    environment: string = 'production',
    encrypt: boolean = true
  ): void {
    const config: SecureConfig = {
      key,
      value: encrypt ? JSON.stringify(EncryptionService.encrypt(value, this.ENCRYPTION_KEY)) : value,
      encrypted: encrypt,
      environment,
      lastUpdated: new Date().toISOString(),
      accessLevel: this.determineAccessLevel(key)
    };

    this.CONFIG_CACHE.set(`${environment}:${key}`, config);
    
    // Also set in process.env for immediate availability
    if (!encrypt) {
      process.env[key] = value;
    }
  }

  // Determine access level based on key name
  private static determineAccessLevel(key: string): SecureConfig['accessLevel'] {
    const secretKeys = [
      'SECRET', 'KEY', 'TOKEN', 'PASSWORD', 'PRIVATE', 'API_KEY',
      'DATABASE_URL', 'JWT_SECRET', 'ENCRYPTION_KEY'
    ];
    
    const privateKeys = [
      'DATABASE', 'REDIS', 'EMAIL', 'PAYMENT', 'STRIPE', 'PAYPAL'
    ];

    const upperKey = key.toUpperCase();
    
    if (secretKeys.some(secret => upperKey.includes(secret))) {
      return 'secret';
    } else if (privateKeys.some(privateKey => upperKey.includes(privateKey))) {
      return 'private';
    } else {
      return 'public';
    }
  }

  // Log access to environment variables
  private static logAccess(key: string, environment: string): void {
    this.ACCESS_LOG.push({
      key,
      accessedAt: new Date().toISOString(),
      environment
    });

    // Keep only last 1000 entries
    if (this.ACCESS_LOG.length > 1000) {
      this.ACCESS_LOG.splice(0, this.ACCESS_LOG.length - 1000);
    }
  }

  // Get access log
  static getAccessLog(): Array<{ key: string; accessedAt: string; environment: string }> {
    return [...this.ACCESS_LOG];
  }

  // Validate environment configuration
  static validateEnvironmentConfig(): {
    valid: boolean;
    missing: string[];
    warnings: string[];
    recommendations: string[];
  } {
    const requiredVars = [
      'DATABASE_URL',
      'JWT_SECRET',
      'NEXTAUTH_SECRET',
      'NEXTAUTH_URL'
    ];

    const recommendedVars = [
      'ENV_ENCRYPTION_KEY',
      'SESSION_ENCRYPTION_KEY',
      'API_RATE_LIMIT_KEY',
      'CORS_ORIGIN'
    ];

    const missing: string[] = [];
    const warnings: string[] = [];
    const recommendations: string[] = [];

    // Check required variables
    for (const varName of requiredVars) {
      if (!this.getSecureConfig(varName)) {
        missing.push(varName);
      }
    }

    // Check recommended variables
    for (const varName of recommendedVars) {
      if (!this.getSecureConfig(varName)) {
        recommendations.push(`Consider setting ${varName} for enhanced security`);
      }
    }

    // Check for weak secrets
    const jwtSecret = this.getSecureConfig('JWT_SECRET');
    if (jwtSecret && jwtSecret.length < 32) {
      warnings.push('JWT_SECRET should be at least 32 characters long');
    }

    const nextAuthSecret = this.getSecureConfig('NEXTAUTH_SECRET');
    if (nextAuthSecret && nextAuthSecret.length < 32) {
      warnings.push('NEXTAUTH_SECRET should be at least 32 characters long');
    }

    // Check for development secrets in production
    if (process.env.NODE_ENV === 'production') {
      const devSecrets = ['dev', 'test', 'localhost', '123456', 'password'];
      for (const [key, value] of Object.entries(process.env)) {
        if (value && devSecrets.some(secret => value.toLowerCase().includes(secret))) {
          warnings.push(`Environment variable ${key} may contain development values`);
        }
      }
    }

    return {
      valid: missing.length === 0,
      missing,
      warnings,
      recommendations
    };
  }

  // Rotate encryption key
  static async rotateEncryptionKey(): Promise<{ success: boolean; message: string }> {
    try {
      const newKey = EncryptionService.generateKey();
      
      // Re-encrypt all cached encrypted values
      for (const [cacheKey, config] of this.CONFIG_CACHE.entries()) {
        if (config.encrypted) {
          try {
            const decrypted = EncryptionService.decrypt(JSON.parse(config.value), this.ENCRYPTION_KEY);
            const reEncrypted = EncryptionService.encrypt(decrypted, newKey);
            config.value = JSON.stringify(reEncrypted);
            config.lastUpdated = new Date().toISOString();
          } catch (error) {
            console.error(`Failed to re-encrypt ${config.key}:`, error);
          }
        }
      }

      // Update the encryption key
      process.env.ENV_ENCRYPTION_KEY = newKey;
      
      return {
        success: true,
        message: 'Encryption key rotated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to rotate encryption key: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  // Get configuration summary
  static getConfigurationSummary(): {
    totalConfigs: number;
    encryptedConfigs: number;
    accessLevels: Record<string, number>;
    lastAccessed: string | null;
  } {
    const accessLevels: Record<string, number> = { public: 0, private: 0, secret: 0 };
    let encryptedConfigs = 0;

    for (const config of this.CONFIG_CACHE.values()) {
      accessLevels[config.accessLevel]++;
      if (config.encrypted) encryptedConfigs++;
    }

    const lastAccessed = this.ACCESS_LOG.length > 0 
      ? this.ACCESS_LOG[this.ACCESS_LOG.length - 1].accessedAt 
      : null;

    return {
      totalConfigs: this.CONFIG_CACHE.size,
      encryptedConfigs,
      accessLevels,
      lastAccessed
    };
  }

  // Clear sensitive data from memory
  static clearSensitiveData(): void {
    this.CONFIG_CACHE.clear();
    this.ACCESS_LOG.length = 0;
    
    // Clear sensitive environment variables from memory
    const sensitiveKeys = Object.keys(process.env).filter(key => 
      this.determineAccessLevel(key) === 'secret'
    );
    
    for (const key of sensitiveKeys) {
      delete process.env[key];
    }
  }

  // Generate secure random values for missing configs
  static generateSecureDefaults(): Record<string, string> {
    return {
      JWT_SECRET: crypto.randomBytes(64).toString('hex'),
      NEXTAUTH_SECRET: crypto.randomBytes(64).toString('hex'),
      ENV_ENCRYPTION_KEY: EncryptionService.generateKey(),
      SESSION_ENCRYPTION_KEY: EncryptionService.generateKey(),
      API_RATE_LIMIT_KEY: crypto.randomBytes(32).toString('hex')
    };
  }
}
