import { EncryptionService } from './encryptionService';

export interface PIIDetectionResult {
  hasPII: boolean;
  detectedTypes: string[];
  maskedContent: string;
  confidence: number;
}

export class PIIDetectionService {
  // Common PII patterns
  private static readonly PII_PATTERNS = {
    email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    phone: /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g,
    ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g,
    creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    ipAddress: /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g,
    address: /\b\d+\s+[A-Za-z\s]+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd)\b/gi,
    dateOfBirth: /\b(?:0[1-9]|1[0-2])[\/\-](?:0[1-9]|[12][0-9]|3[01])[\/\-](?:19|20)\d{2}\b/g,
    passport: /\b[A-Z]{1,2}\d{6,9}\b/g,
    license: /\b[A-Z]{1,2}\d{6,8}\b/g
  };

  // Detect PII in text content
  static detectPII(content: string): PIIDetectionResult {
    const detectedTypes: string[] = [];
    let maskedContent = content;
    let confidence = 0;

    // Check each PII pattern
    for (const [type, pattern] of Object.entries(this.PII_PATTERNS)) {
      const matches = content.match(pattern);
      if (matches && matches.length > 0) {
        detectedTypes.push(type);
        confidence += matches.length * 0.2; // Increase confidence with more matches
        
        // Mask the detected PII
        maskedContent = maskedContent.replace(pattern, this.maskPII(type));
      }
    }

    // Additional heuristics
    if (this.containsPersonalInfo(content)) {
      detectedTypes.push('personal_info');
      confidence += 0.3;
    }

    return {
      hasPII: detectedTypes.length > 0,
      detectedTypes,
      maskedContent,
      confidence: Math.min(confidence, 1.0)
    };
  }

  // Mask PII based on type
  private static maskPII(type: string): string {
    switch (type) {
      case 'email':
        return '[EMAIL_REDACTED]';
      case 'phone':
        return '[PHONE_REDACTED]';
      case 'ssn':
        return '[SSN_REDACTED]';
      case 'creditCard':
        return '[CARD_REDACTED]';
      case 'ipAddress':
        return '[IP_REDACTED]';
      case 'address':
        return '[ADDRESS_REDACTED]';
      case 'dateOfBirth':
        return '[DOB_REDACTED]';
      case 'passport':
        return '[PASSPORT_REDACTED]';
      case 'license':
        return '[LICENSE_REDACTED]';
      default:
        return '[PII_REDACTED]';
    }
  }

  // Check for personal information using keywords
  private static containsPersonalInfo(content: string): boolean {
    const personalKeywords = [
      'my name is', 'i am', 'i live at', 'my address is',
      'my phone number is', 'my email is', 'my social security',
      'my credit card', 'my bank account', 'my driver license',
      'my passport', 'my date of birth', 'my birthday'
    ];

    const lowerContent = content.toLowerCase();
    return personalKeywords.some(keyword => lowerContent.includes(keyword));
  }

  // Encrypt sensitive content
  static encryptSensitiveContent(content: string, key: string): string {
    const detection = this.detectPII(content);
    
    if (detection.hasPII) {
      // Encrypt the entire content if PII is detected
      const encrypted = EncryptionService.encrypt(content, key);
      return JSON.stringify(encrypted);
    }
    
    return content; // Return original if no PII detected
  }

  // Decrypt sensitive content
  static decryptSensitiveContent(encryptedContent: string, key: string): string {
    try {
      const encrypted = JSON.parse(encryptedContent);
      return EncryptionService.decrypt(encrypted, key);
    } catch (error) {
      // If parsing fails, assume it's not encrypted
      return encryptedContent;
    }
  }

  // Sanitize user input
  static sanitizeInput(input: string): string {
    const detection = this.detectPII(input);
    return detection.maskedContent;
  }

  // Check if content should be encrypted
  static shouldEncrypt(content: string): boolean {
    const detection = this.detectPII(content);
    return detection.hasPII && detection.confidence > 0.5;
  }

  // Get PII detection report
  static getDetectionReport(content: string): {
    hasPII: boolean;
    types: string[];
    confidence: number;
    recommendation: string;
  } {
    const detection = this.detectPII(content);
    
    let recommendation = 'Content appears safe';
    if (detection.hasPII) {
      if (detection.confidence > 0.8) {
        recommendation = 'High PII confidence - encryption recommended';
      } else if (detection.confidence > 0.5) {
        recommendation = 'Medium PII confidence - review recommended';
      } else {
        recommendation = 'Low PII confidence - monitor for accuracy';
      }
    }

    return {
      hasPII: detection.hasPII,
      types: detection.detectedTypes,
      confidence: detection.confidence,
      recommendation
    };
  }
}
