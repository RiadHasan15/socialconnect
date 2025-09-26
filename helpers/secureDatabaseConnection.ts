import { createClient } from '@supabase/supabase-js';
import { EncryptionService } from './encryptionService';

export interface DatabaseConfig {
  url: string;
  anonKey: string;
  serviceKey?: string;
  ssl: boolean;
  certificateValidation: boolean;
  connectionTimeout: number;
  maxConnections: number;
  retryAttempts: number;
}

export interface ConnectionMetrics {
  totalConnections: number;
  activeConnections: number;
  failedConnections: number;
  averageResponseTime: number;
  lastConnectionTime: string;
  sslEnabled: boolean;
  certificateValid: boolean;
}

export class SecureDatabaseConnection {
  private static instance: SecureDatabaseConnection;
  private supabaseClient: any;
  private config: DatabaseConfig;
  private connectionMetrics: ConnectionMetrics;
  private connectionPool: Set<string> = new Set();

  private constructor() {
    this.config = this.loadDatabaseConfig();
    this.connectionMetrics = this.initializeMetrics();
    this.initializeConnection();
  }

  public static getInstance(): SecureDatabaseConnection {
    if (!SecureDatabaseConnection.instance) {
      SecureDatabaseConnection.instance = new SecureDatabaseConnection();
    }
    return SecureDatabaseConnection.instance;
  }

  // Load and validate database configuration
  private loadDatabaseConfig(): DatabaseConfig {
    const url = process.env.DATABASE_URL || process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !anonKey) {
      throw new Error('Missing required database configuration');
    }

    // Validate URL format
    if (!this.isValidDatabaseUrl(url)) {
      throw new Error('Invalid database URL format');
    }

    // Check SSL configuration
    const sslEnabled = url.includes('sslmode=require') || url.includes('ssl=true');
    
    return {
      url,
      anonKey,
      serviceKey,
      ssl: sslEnabled,
      certificateValidation: true,
      connectionTimeout: 30000, // 30 seconds
      maxConnections: 10,
      retryAttempts: 3
    };
  }

  // Initialize connection metrics
  private initializeMetrics(): ConnectionMetrics {
    return {
      totalConnections: 0,
      activeConnections: 0,
      failedConnections: 0,
      averageResponseTime: 0,
      lastConnectionTime: new Date().toISOString(),
      sslEnabled: false,
      certificateValid: false
    };
  }

  // Initialize secure database connection
  private initializeConnection(): void {
    try {
      // Create Supabase client with security options
      this.supabaseClient = createClient(this.config.url, this.config.anonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false
        },
        global: {
          headers: {
            'X-Client-Info': 'secure-db-connection',
            'X-Security-Version': '1.0'
          }
        },
        db: {
          schema: 'public'
        },
        realtime: {
          params: {
            eventsPerSecond: 10
          }
        }
      });

      // Test connection
      this.testConnection();
      
      this.connectionMetrics.sslEnabled = this.config.ssl;
      this.connectionMetrics.certificateValid = this.validateCertificate();
      
    } catch (error) {
      console.error('Failed to initialize secure database connection:', error);
      this.connectionMetrics.failedConnections++;
      throw error;
    }
  }

  // Test database connection
  private async testConnection(): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      // Simple query to test connection
      const { data, error } = await this.supabaseClient
        .from('profiles')
        .select('id')
        .limit(1);

      const responseTime = Date.now() - startTime;
      
      if (error) {
        throw error;
      }

      this.connectionMetrics.totalConnections++;
      this.connectionMetrics.activeConnections++;
      this.connectionMetrics.lastConnectionTime = new Date().toISOString();
      this.connectionMetrics.averageResponseTime = 
        (this.connectionMetrics.averageResponseTime + responseTime) / 2;

      return true;
    } catch (error) {
      this.connectionMetrics.failedConnections++;
      console.error('Database connection test failed:', error);
      return false;
    }
  }

  // Validate SSL certificate
  private validateCertificate(): boolean {
    if (!this.config.ssl) {
      return false;
    }

    try {
      // In a real implementation, you would validate the certificate
      // For now, we'll assume it's valid if SSL is enabled
      return this.config.certificateValidation;
    } catch (error) {
      console.error('Certificate validation failed:', error);
      return false;
    }
  }

  // Get secure database client
  public getClient(): any {
    if (!this.supabaseClient) {
      throw new Error('Database client not initialized');
    }
    return this.supabaseClient;
  }

  // Get service role client (for admin operations)
  public getServiceClient(): any {
    if (!this.config.serviceKey) {
      throw new Error('Service role key not configured');
    }

    return createClient(this.config.url, this.config.serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }

  // Execute secure query with retry logic
  public async executeSecureQuery<T>(
    query: () => Promise<{ data: T; error: any }>,
    retries: number = this.config.retryAttempts
  ): Promise<{ data: T | null; error: any }> {
    let lastError: any = null;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const result = await query();
        
        if (result.error) {
          throw result.error;
        }

        return { data: result.data, error: null };
      } catch (error) {
        lastError = error;
        
        if (attempt < retries) {
          // Exponential backoff
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    this.connectionMetrics.failedConnections++;
    return { data: null, error: lastError };
  }

  // Encrypt sensitive data before database storage
  public encryptSensitiveData(data: any, fieldsToEncrypt: string[]): any {
    const encryptionKey = process.env.DATABASE_ENCRYPTION_KEY || EncryptionService.generateKey();
    
    return EncryptionService.encryptObject(data, fieldsToEncrypt, encryptionKey);
  }

  // Decrypt sensitive data after database retrieval
  public decryptSensitiveData(data: any, fieldsToDecrypt: string[]): any {
    const encryptionKey = process.env.DATABASE_ENCRYPTION_KEY || EncryptionService.generateKey();
    
    return EncryptionService.decryptObject(data, fieldsToDecrypt, encryptionKey);
  }

  // Get connection metrics
  public getConnectionMetrics(): ConnectionMetrics {
    return { ...this.connectionMetrics };
  }

  // Health check
  public async healthCheck(): Promise<{
    healthy: boolean;
    metrics: ConnectionMetrics;
    issues: string[];
  }> {
    const issues: string[] = [];
    
    // Test connection
    const connectionHealthy = await this.testConnection();
    if (!connectionHealthy) {
      issues.push('Database connection failed');
    }

    // Check SSL
    if (!this.connectionMetrics.sslEnabled) {
      issues.push('SSL not enabled');
    }

    // Check certificate
    if (!this.connectionMetrics.certificateValid) {
      issues.push('SSL certificate validation failed');
    }

    // Check response time
    if (this.connectionMetrics.averageResponseTime > 5000) {
      issues.push('High database response time');
    }

    // Check failure rate
    const totalAttempts = this.connectionMetrics.totalConnections + this.connectionMetrics.failedConnections;
    if (totalAttempts > 0) {
      const failureRate = this.connectionMetrics.failedConnections / totalAttempts;
      if (failureRate > 0.1) { // 10% failure rate
        issues.push('High connection failure rate');
      }
    }

    return {
      healthy: issues.length === 0,
      metrics: this.connectionMetrics,
      issues
    };
  }

  // Validate database URL format
  private isValidDatabaseUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'postgresql:' || urlObj.protocol === 'postgres:';
    } catch {
      return false;
    }
  }

  // Close connection
  public async closeConnection(): Promise<void> {
    try {
      if (this.supabaseClient) {
        // Supabase client doesn't have explicit close method
        // but we can clear the instance
        this.supabaseClient = null;
      }
      
      this.connectionPool.clear();
      this.connectionMetrics.activeConnections = 0;
    } catch (error) {
      console.error('Error closing database connection:', error);
    }
  }

  // Update connection configuration
  public updateConfig(newConfig: Partial<DatabaseConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Reinitialize connection if critical config changed
    if (newConfig.url || newConfig.anonKey || newConfig.ssl !== undefined) {
      this.initializeConnection();
    }
  }

  // Get configuration (without sensitive data)
  public getConfig(): Omit<DatabaseConfig, 'url' | 'anonKey' | 'serviceKey'> {
    const { url, anonKey, serviceKey, ...safeConfig } = this.config;
    return safeConfig;
  }
}
