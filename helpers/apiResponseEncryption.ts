import { EncryptionService } from './encryptionService';
import { PIIDetectionService } from './piiDetectionService';

export interface EncryptionConfig {
  encryptSensitiveFields: boolean;
  encryptPII: boolean;
  encryptFinancialData: boolean;
  encryptPersonalData: boolean;
}

export class APIResponseEncryption {
  // Default encryption configuration
  private static readonly DEFAULT_CONFIG: EncryptionConfig = {
    encryptSensitiveFields: true,
    encryptPII: true,
    encryptFinancialData: true,
    encryptPersonalData: true
  };

  // Fields that should always be encrypted
  private static readonly SENSITIVE_FIELDS = [
    'email', 'phone', 'address', 'ssn', 'credit_card', 'bank_account',
    'password', 'api_key', 'secret', 'token', 'private_key',
    'financial_data', 'payment_info', 'billing_address'
  ];

  // Encrypt API response data
  static encryptResponse(
    data: any,
    userKey: string,
    config: EncryptionConfig = this.DEFAULT_CONFIG
  ): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map(item => this.encryptResponse(item, userKey, config));
    }

    const encrypted = { ...data };

    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        // Check if field should be encrypted
        if (this.shouldEncryptField(key, value, config)) {
          encrypted[key] = this.encryptField(value, userKey);
        }
      } else if (typeof value === 'object' && value !== null) {
        // Recursively encrypt nested objects
        encrypted[key] = this.encryptResponse(value, userKey, config);
      }
    }

    return encrypted;
  }

  // Decrypt API response data
  static decryptResponse(data: any, userKey: string): any {
    if (!data || typeof data !== 'object') {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map(item => this.decryptResponse(item, userKey));
    }

    const decrypted = { ...data };

    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string' && this.isEncryptedField(value)) {
        try {
          decrypted[key] = this.decryptField(value, userKey);
        } catch (error) {
          console.error(`Failed to decrypt field ${key}:`, error);
          decrypted[key] = value; // Return original if decryption fails
        }
      } else if (typeof value === 'object' && value !== null) {
        // Recursively decrypt nested objects
        decrypted[key] = this.decryptResponse(value, userKey);
      }
    }

    return decrypted;
  }

  // Check if field should be encrypted
  private static shouldEncryptField(fieldName: string, value: string, config: EncryptionConfig): boolean {
    const lowerFieldName = fieldName.toLowerCase();

    // Check sensitive fields
    if (config.encryptSensitiveFields && this.SENSITIVE_FIELDS.some(field => 
      lowerFieldName.includes(field)
    )) {
      return true;
    }

    // Check PII detection
    if (config.encryptPII && PIIDetectionService.shouldEncrypt(value)) {
      return true;
    }

    // Check financial data patterns
    if (config.encryptFinancialData && this.isFinancialData(fieldName, value)) {
      return true;
    }

    // Check personal data patterns
    if (config.encryptPersonalData && this.isPersonalData(fieldName, value)) {
      return true;
    }

    return false;
  }

  // Check if data contains financial information
  private static isFinancialData(fieldName: string, value: string): boolean {
    const financialKeywords = [
      'balance', 'amount', 'price', 'cost', 'payment', 'transaction',
      'wallet', 'coin', 'currency', 'billing', 'invoice', 'receipt'
    ];

    const lowerFieldName = fieldName.toLowerCase();
    const lowerValue = value.toLowerCase();

    return financialKeywords.some(keyword => 
      lowerFieldName.includes(keyword) || lowerValue.includes(keyword)
    );
  }

  // Check if data contains personal information
  private static isPersonalData(fieldName: string, value: string): boolean {
    const personalKeywords = [
      'name', 'age', 'birth', 'gender', 'location', 'address',
      'profile', 'bio', 'description', 'personal', 'private'
    ];

    const lowerFieldName = fieldName.toLowerCase();
    const lowerValue = value.toLowerCase();

    return personalKeywords.some(keyword => 
      lowerFieldName.includes(keyword) || lowerValue.includes(keyword)
    );
  }

  // Encrypt a field value
  private static encryptField(value: string, key: string): string {
    const encrypted = EncryptionService.encrypt(value, key);
    return `ENCRYPTED:${JSON.stringify(encrypted)}`;
  }

  // Decrypt a field value
  private static decryptField(encryptedValue: string, key: string): string {
    if (!encryptedValue.startsWith('ENCRYPTED:')) {
      return encryptedValue;
    }

    const encryptedData = JSON.parse(encryptedValue.substring(10));
    return EncryptionService.decrypt(encryptedData, key);
  }

  // Check if field is encrypted
  private static isEncryptedField(value: string): boolean {
    return value.startsWith('ENCRYPTED:');
  }

  // Create encryption middleware for API routes
  static createEncryptionMiddleware(userKeyExtractor: (req: any) => string) {
    return (req: any, res: any, next: any) => {
      const originalJson = res.json;
      
      res.json = function(data: any) {
        try {
          const userKey = userKeyExtractor(req);
          if (userKey) {
            const encryptedData = APIResponseEncryption.encryptResponse(data, userKey);
            return originalJson.call(this, encryptedData);
          }
        } catch (error) {
          console.error('Response encryption error:', error);
        }
        
        return originalJson.call(this, data);
      };
      
      next();
    };
  }

  // Encrypt specific fields in request body
  static encryptRequestBody(
    body: any,
    fieldsToEncrypt: string[],
    key: string
  ): any {
    if (!body || typeof body !== 'object') {
      return body;
    }

    const encrypted = { ...body };

    for (const field of fieldsToEncrypt) {
      if (body[field] && typeof body[field] === 'string') {
        encrypted[field] = this.encryptField(body[field], key);
      }
    }

    return encrypted;
  }

  // Decrypt specific fields in request body
  static decryptRequestBody(
    body: any,
    fieldsToDecrypt: string[],
    key: string
  ): any {
    if (!body || typeof body !== 'object') {
      return body;
    }

    const decrypted = { ...body };

    for (const field of fieldsToDecrypt) {
      if (body[field] && typeof body[field] === 'string' && this.isEncryptedField(body[field])) {
        try {
          decrypted[field] = this.decryptField(body[field], key);
        } catch (error) {
          console.error(`Failed to decrypt field ${field}:`, error);
          decrypted[field] = body[field];
        }
      }
    }

    return decrypted;
  }

  // Get encryption status for debugging
  static getEncryptionStatus(data: any): {
    totalFields: number;
    encryptedFields: number;
    encryptionRatio: number;
  } {
    let totalFields = 0;
    let encryptedFields = 0;

    const countFields = (obj: any) => {
      if (typeof obj === 'object' && obj !== null) {
        if (Array.isArray(obj)) {
          obj.forEach(countFields);
        } else {
          for (const value of Object.values(obj)) {
            if (typeof value === 'string') {
              totalFields++;
              if (this.isEncryptedField(value)) {
                encryptedFields++;
              }
            } else if (typeof value === 'object') {
              countFields(value);
            }
          }
        }
      }
    };

    countFields(data);

    return {
      totalFields,
      encryptedFields,
      encryptionRatio: totalFields > 0 ? encryptedFields / totalFields : 0
    };
  }
}
