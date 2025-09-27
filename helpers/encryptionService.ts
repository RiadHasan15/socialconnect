import crypto from 'crypto';

export class EncryptionService {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly KEY_LENGTH = 32; // 256 bits
  private static readonly IV_LENGTH = 16; // 128 bits
  private static readonly TAG_LENGTH = 16; // 128 bits

  // Generate a random encryption key
  static generateKey(): string {
    return crypto.randomBytes(this.KEY_LENGTH).toString('base64');
  }

  // Derive key from password using PBKDF2
  static deriveKey(password: string, salt: string): string {
    const key = crypto.pbkdf2Sync(password, salt, 100000, this.KEY_LENGTH, 'sha256');
    return key.toString('base64');
  }

  // Encrypt data with AES-256-GCM
  static encrypt(data: string, key: string): { encrypted: string; iv: string; tag: string } {
    const keyBuffer = Buffer.from(key, 'base64');
    const iv = crypto.randomBytes(this.IV_LENGTH);
    const cipher = crypto.createCipheriv(this.ALGORITHM, keyBuffer, iv);
    cipher.setAAD(Buffer.from('socialconnect', 'utf8')); // Additional authenticated data

    let encrypted = cipher.update(data, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    
    const tag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('base64'),
      tag: tag.toString('base64')
    };
  }

  // Decrypt data with AES-256-GCM
  static decrypt(encryptedData: { encrypted: string; iv: string; tag: string }, key: string): string {
    const keyBuffer = Buffer.from(key, 'base64');
    const iv = Buffer.from(encryptedData.iv, 'base64');
    const tag = Buffer.from(encryptedData.tag, 'base64');
    
    const decipher = crypto.createDecipheriv(this.ALGORITHM, keyBuffer, iv);
    decipher.setAAD(Buffer.from('socialconnect', 'utf8'));
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(encryptedData.encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  // Encrypt sensitive fields in an object
  static encryptObject(obj: Record<string, any>, fieldsToEncrypt: string[], key: string): Record<string, any> {
    const encrypted = { ...obj };
    
    for (const field of fieldsToEncrypt) {
      if (obj[field] && typeof obj[field] === 'string') {
        const encryptedData = this.encrypt(obj[field], key);
        encrypted[field] = JSON.stringify(encryptedData);
      }
    }
    
    return encrypted;
  }

  // Decrypt sensitive fields in an object
  static decryptObject(obj: Record<string, any>, fieldsToDecrypt: string[], key: string): Record<string, any> {
    const decrypted = { ...obj };
    
    for (const field of fieldsToDecrypt) {
      if (obj[field] && typeof obj[field] === 'string') {
        try {
          const encryptedData = JSON.parse(obj[field]);
          decrypted[field] = this.decrypt(encryptedData, key);
        } catch (error) {
          console.error(`Failed to decrypt field ${field}:`, error);
          decrypted[field] = obj[field]; // Return original if decryption fails
        }
      }
    }
    
    return decrypted;
  }

  // Hash data with SHA-256
  static hash(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  // Generate HMAC for data integrity
  static generateHMAC(data: string, key: string): string {
    return crypto.createHmac('sha256', key).update(data).digest('hex');
  }

  // Verify HMAC
  static verifyHMAC(data: string, key: string, hmac: string): boolean {
    const expectedHmac = this.generateHMAC(data, key);
    return crypto.timingSafeEqual(Buffer.from(hmac, 'hex'), Buffer.from(expectedHmac, 'hex'));
  }

  // Encrypt file content
  static encryptFile(fileBuffer: Buffer, key: string): { encrypted: Buffer; iv: string; tag: string } {
    const keyBuffer = Buffer.from(key, 'base64');
    const iv = crypto.randomBytes(this.IV_LENGTH);
    const cipher = crypto.createCipheriv(this.ALGORITHM, keyBuffer, iv);
    cipher.setAAD(Buffer.from('socialconnect-file', 'utf8'));

    const encrypted = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
    const tag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('base64'),
      tag: tag.toString('base64')
    };
  }

  // Decrypt file content
  static decryptFile(encryptedBuffer: Buffer, key: string, iv: string, tag: string): Buffer {
    const keyBuffer = Buffer.from(key, 'base64');
    const ivBuffer = Buffer.from(iv, 'base64');
    const tagBuffer = Buffer.from(tag, 'base64');
    
    const decipher = crypto.createDecipheriv(this.ALGORITHM, keyBuffer, ivBuffer);
    decipher.setAAD(Buffer.from('socialconnect-file', 'utf8'));
    decipher.setAuthTag(tagBuffer);

    return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  }
}
