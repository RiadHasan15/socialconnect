import crypto from 'crypto';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const execAsync = promisify(exec);

/**
 * File Security and Virus Scanning Service
 * Comprehensive file validation and malware detection
 */
export class FileSecurityService {
  /**
   * Dangerous file extensions that should never be allowed
   */
  private static readonly DANGEROUS_EXTENSIONS = [
    '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.vbe', '.js', '.jse',
    '.wsf', '.wsh', '.msc', '.msi', '.msp', '.dll', '.cpl', '.jar', '.app', '.deb',
    '.rpm', '.dmg', '.pkg', '.run', '.bin', '.elf', '.so', '.dylib', '.sys'
  ];

  /**
   * Suspicious file extensions that require extra validation
   */
  private static readonly SUSPICIOUS_EXTENSIONS = [
    '.html', '.htm', '.xml', '.svg', '.swf', '.zip', '.rar', '.7z', '.tar', '.gz'
  ];

  /**
   * Magic bytes for common file types (for MIME type verification)
   */
  private static readonly FILE_MAGIC_BYTES: Record<string, { signature: Buffer; offset?: number }> = {
    'image/jpeg': { signature: Buffer.from([0xFF, 0xD8, 0xFF]) },
    'image/png': { signature: Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) },
    'image/gif': { signature: Buffer.from([0x47, 0x49, 0x46, 0x38]) },
    'image/webp': { signature: Buffer.from([0x52, 0x49, 0x46, 0x46]), offset: 0 },
    'video/mp4': { signature: Buffer.from([0x66, 0x74, 0x79, 0x70]), offset: 4 },
    'video/quicktime': { signature: Buffer.from([0x66, 0x74, 0x79, 0x70, 0x71, 0x74]), offset: 4 },
    'application/pdf': { signature: Buffer.from([0x25, 0x50, 0x44, 0x46]) },
    'application/zip': { signature: Buffer.from([0x50, 0x4B, 0x03, 0x04]) },
  };

  /**
   * Known malware signatures (simplified examples)
   */
  private static readonly MALWARE_SIGNATURES = [
    Buffer.from('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'), // EICAR test
    Buffer.from([0x4D, 0x5A]), // PE executable header (MZ)
    Buffer.from([0x7F, 0x45, 0x4C, 0x46]), // ELF executable header
  ];

  /**
   * Validate file based on extension, MIME type, and content
   */
  static async validateFile(filePath: string, originalName: string, mimeType: string): Promise<{
    isValid: boolean;
    reasons: string[];
    riskLevel: 'low' | 'medium' | 'high';
    fileInfo: {
      size: number;
      actualMimeType?: string;
      hash: string;
    };
  }> {
    const reasons: string[] = [];
    let riskLevel: 'low' | 'medium' | 'high' = 'low';

    try {
      // Get file stats
      const stats = await fs.stat(filePath);
      const fileBuffer = await fs.readFile(filePath);
      
      // Generate file hash for tracking
      const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

      // Check file size (100MB limit)
      if (stats.size > 100 * 1024 * 1024) {
        reasons.push('File size exceeds 100MB limit');
        riskLevel = 'medium';
      }

      // Check for dangerous extensions
      const extension = path.extname(originalName).toLowerCase();
      if (this.DANGEROUS_EXTENSIONS.includes(extension)) {
        reasons.push(`Dangerous file extension: ${extension}`);
        riskLevel = 'high';
      }

      // Check for suspicious extensions
      if (this.SUSPICIOUS_EXTENSIONS.includes(extension)) {
        reasons.push(`Suspicious file extension requires extra validation: ${extension}`);
        if (riskLevel === 'low') riskLevel = 'medium';
      }

      // Verify MIME type matches file content
      const actualMimeType = await this.detectMimeType(fileBuffer);
      if (actualMimeType && actualMimeType !== mimeType) {
        reasons.push(`MIME type mismatch: declared ${mimeType}, actual ${actualMimeType}`);
        riskLevel = 'high';
      }

      // Check for embedded executables
      if (await this.containsExecutableCode(fileBuffer)) {
        reasons.push('File contains embedded executable code');
        riskLevel = 'high';
      }

      // Check for malware signatures
      const malwareCheck = await this.scanForMalware(fileBuffer);
      if (malwareCheck.isInfected) {
        reasons.push(`Malware detected: ${malwareCheck.signatures.join(', ')}`);
        riskLevel = 'high';
      }

      // Check for suspicious metadata
      const metadataCheck = await this.validateMetadata(filePath, extension);
      if (!metadataCheck.isValid) {
        reasons.push(...metadataCheck.issues);
        if (riskLevel !== 'high') riskLevel = 'medium';
      }

      return {
        isValid: reasons.length === 0,
        reasons,
        riskLevel,
        fileInfo: {
          size: stats.size,
          actualMimeType: actualMimeType || undefined,
          hash,
        },
      };
    } catch (error) {
      return {
        isValid: false,
        reasons: [`File validation error: ${error}`],
        riskLevel: 'high',
        fileInfo: {
          size: 0,
          hash: '',
        },
      };
    }
  }

  /**
   * Detect actual MIME type from file content
   */
  private static async detectMimeType(buffer: Buffer): Promise<string | null> {
    for (const [mimeType, { signature, offset = 0 }] of Object.entries(this.FILE_MAGIC_BYTES)) {
      if (buffer.length >= signature.length + offset) {
        const slice = buffer.slice(offset, offset + signature.length);
        if (slice.equals(signature)) {
          return mimeType;
        }
      }
    }
    return null;
  }

  /**
   * Check if file contains embedded executable code
   */
  private static async containsExecutableCode(buffer: Buffer): Promise<boolean> {
    // Check for PE header (Windows executables)
    if (buffer.includes(Buffer.from([0x4D, 0x5A]))) {
      return true;
    }

    // Check for ELF header (Linux executables)
    if (buffer.includes(Buffer.from([0x7F, 0x45, 0x4C, 0x46]))) {
      return true;
    }

    // Check for Mach-O header (macOS executables)
    if (buffer.includes(Buffer.from([0xFE, 0xED, 0xFA, 0xCE])) || 
        buffer.includes(Buffer.from([0xFE, 0xED, 0xFA, 0xCF]))) {
      return true;
    }

    // Check for script headers
    const scriptHeaders = [
      '#!/bin/sh', '#!/bin/bash', '#!/usr/bin/env', '<script', 'javascript:', 'vbscript:'
    ];

    const fileContent = buffer.toString('utf8', 0, Math.min(1024, buffer.length));
    for (const header of scriptHeaders) {
      if (fileContent.toLowerCase().includes(header.toLowerCase())) {
        return true;
      }
    }

    return false;
  }

  /**
   * Basic malware signature scanning
   */
  private static async scanForMalware(buffer: Buffer): Promise<{
    isInfected: boolean;
    signatures: string[];
  }> {
    const detectedSignatures: string[] = [];

    for (let i = 0; i < this.MALWARE_SIGNATURES.length; i++) {
      const signature = this.MALWARE_SIGNATURES[i];
      if (buffer.includes(signature)) {
        detectedSignatures.push(`Signature_${i + 1}`);
      }
    }

    // Check for suspicious strings
    const fileContent = buffer.toString('utf8', 0, Math.min(10000, buffer.length));
    const suspiciousStrings = [
      'eval(', 'exec(', 'system(', 'shell_exec', 'passthru',
      'base64_decode', 'gzinflate', 'str_rot13', 'createobject',
      'wscript.shell', 'cmd.exe', '/bin/sh', 'powershell'
    ];

    for (const suspicious of suspiciousStrings) {
      if (fileContent.toLowerCase().includes(suspicious.toLowerCase())) {
        detectedSignatures.push(`Suspicious_string: ${suspicious}`);
      }
    }

    return {
      isInfected: detectedSignatures.length > 0,
      signatures: detectedSignatures,
    };
  }

  /**
   * Validate file metadata for suspicious content
   */
  private static async validateMetadata(filePath: string, extension: string): Promise<{
    isValid: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];

    try {
      // For image files, check for embedded scripts or unusual metadata
      if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extension)) {
        const buffer = await fs.readFile(filePath);
        const content = buffer.toString('utf8');

        // Check for embedded JavaScript or other scripts
        if (content.includes('<script') || content.includes('javascript:') || content.includes('vbscript:')) {
          issues.push('Image contains embedded scripts');
        }

        // Check for unusual EXIF data patterns
        if (content.includes('eval(') || content.includes('exec(')) {
          issues.push('Image contains suspicious EXIF data');
        }
      }

      // For video files, check basic structure
      if (['.mp4', '.mov', '.avi', '.webm'].includes(extension)) {
        // Basic validation - real implementation would use proper video analysis
        const stats = await fs.stat(filePath);
        if (stats.size < 1000) { // Very small video files are suspicious
          issues.push('Video file is unusually small');
        }
      }

    } catch (error) {
      issues.push(`Metadata validation error: ${error}`);
    }

    return {
      isValid: issues.length === 0,
      issues,
    };
  }

  /**
   * Quarantine suspicious files
   */
  static async quarantineFile(filePath: string, reason: string): Promise<{
    quarantinePath: string;
    success: boolean;
    error?: string;
  }> {
    try {
      const quarantineDir = path.join(process.cwd(), 'quarantine');
      await fs.mkdir(quarantineDir, { recursive: true });

      const fileName = path.basename(filePath);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const quarantinePath = path.join(quarantineDir, `${timestamp}_${fileName}`);

      // Move file to quarantine
      await fs.rename(filePath, quarantinePath);

      // Create quarantine log
      const logEntry = {
        originalPath: filePath,
        quarantinePath,
        reason,
        timestamp: new Date().toISOString(),
      };

      const logPath = path.join(quarantineDir, 'quarantine.log');
      await fs.appendFile(logPath, JSON.stringify(logEntry) + '\n');

      return {
        quarantinePath,
        success: true,
      };
    } catch (error) {
      return {
        quarantinePath: '',
        success: false,
        error: `Quarantine failed: ${error}`,
      };
    }
  }

  /**
   * Clean up temporary files securely
   */
  static async secureDelete(filePath: string): Promise<boolean> {
    try {
      // Overwrite file with random data before deletion
      const stats = await fs.stat(filePath);
      const randomData = crypto.randomBytes(Math.min(stats.size, 1024 * 1024)); // Max 1MB of random data
      
      await fs.writeFile(filePath, randomData);
      await fs.unlink(filePath);
      
      return true;
    } catch (error) {
      console.error('Secure delete failed:', error);
      return false;
    }
  }

  /**
   * Generate file integrity hash
   */
  static async generateFileHash(filePath: string, algorithm: 'sha256' | 'md5' | 'sha1' = 'sha256'): Promise<string> {
    const buffer = await fs.readFile(filePath);
    return crypto.createHash(algorithm).update(buffer).digest('hex');
  }

  /**
   * Verify file integrity against known hash
   */
  static async verifyFileIntegrity(filePath: string, expectedHash: string, algorithm: 'sha256' | 'md5' | 'sha1' = 'sha256'): Promise<boolean> {
    const actualHash = await this.generateFileHash(filePath, algorithm);
    return actualHash === expectedHash;
  }

  /**
   * Check if file has been modified recently (potential tampering)
   */
  static async checkRecentModification(filePath: string, maxAgeMinutes: number = 5): Promise<{
    isRecent: boolean;
    modifiedAt: Date;
    ageMinutes: number;
  }> {
    const stats = await fs.stat(filePath);
    const now = new Date();
    const ageMs = now.getTime() - stats.mtime.getTime();
    const ageMinutes = ageMs / (1000 * 60);

    return {
      isRecent: ageMinutes <= maxAgeMinutes,
      modifiedAt: stats.mtime,
      ageMinutes,
    };
  }
}

/**
 * File upload rate limiting
 */
const uploadAttempts = new Map<string, {
  count: number;
  totalSize: number;
  resetTime: number;
}>();

export function checkUploadRateLimit(identifier: string, fileSize: number): {
  isAllowed: boolean;
  remainingUploads: number;
  remainingSize: number;
  resetTime: number;
} {
  const now = Date.now();
  const maxUploads = 50; // 50 uploads per hour
  const maxSize = 500 * 1024 * 1024; // 500MB per hour
  const windowMs = 60 * 60 * 1000; // 1 hour

  let attempts = uploadAttempts.get(identifier);
  
  if (!attempts || now > attempts.resetTime) {
    attempts = {
      count: 1,
      totalSize: fileSize,
      resetTime: now + windowMs,
    };
    uploadAttempts.set(identifier, attempts);
    
    return {
      isAllowed: true,
      remainingUploads: maxUploads - 1,
      remainingSize: maxSize - fileSize,
      resetTime: attempts.resetTime,
    };
  }

  const wouldExceedCount = attempts.count >= maxUploads;
  const wouldExceedSize = attempts.totalSize + fileSize > maxSize;

  if (wouldExceedCount || wouldExceedSize) {
    return {
      isAllowed: false,
      remainingUploads: Math.max(0, maxUploads - attempts.count),
      remainingSize: Math.max(0, maxSize - attempts.totalSize),
      resetTime: attempts.resetTime,
    };
  }

  attempts.count++;
  attempts.totalSize += fileSize;

  return {
    isAllowed: true,
    remainingUploads: maxUploads - attempts.count,
    remainingSize: maxSize - attempts.totalSize,
    resetTime: attempts.resetTime,
  };
}

export default FileSecurityService;
