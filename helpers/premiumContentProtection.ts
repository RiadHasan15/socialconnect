/**
 * Premium Content Protection Service
 * Handles content encryption, watermarking, and secure media serving
 * Provides comprehensive protection for premium content and media files
 */

import supabase from '../utils/supabase/client';
import crypto from 'crypto';

export interface MediaProtectionOptions {
  watermark?: {
    type: 'text' | 'logo' | 'pattern';
    text?: string;
    position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
    opacity?: number;
  };
  blur?: {
    enabled: boolean;
    intensity?: number;
  };
  encryption?: {
    enabled: boolean;
    algorithm?: string;
  };
  downloadRestrictions?: {
    allowDownload: boolean;
    maxDownloads?: number;
    expiresIn?: number; // hours
  };
}

export interface SecureMediaResult {
  success: boolean;
  secureUrl?: string;
  previewUrl?: string;
  error?: string;
  accessToken?: string;
  expiresAt?: Date;
}

export class PremiumContentProtectionService {
  private static supabaseClient = supabase;

  private static readonly ENCRYPTION_ALGORITHM = 'aes-256-gcm';
  private static readonly MASTER_KEY = process.env.CONTENT_ENCRYPTION_MASTER_KEY || 'default-master-key-change-in-production';

  /**
   * Generate secure signed URL for premium media
   */
  static async generateSecureMediaUrl(
    contentId: string,
    contentType: string,
    userId: string,
    mediaPath: string,
    options: MediaProtectionOptions = {}
  ): Promise<SecureMediaResult> {
    try {
      console.log(`[PremiumProtection] Generating secure URL for content ${contentId}, user ${userId}`);

      // Generate access token
      const accessToken = this.generateAccessToken(userId, contentId, contentType);
      
      // Create signed URL with expiration
      const expiresIn = options.downloadRestrictions?.expiresIn || 24; // Default 24 hours
      const expiresAt = new Date(Date.now() + expiresIn * 60 * 60 * 1000);

      // Generate the secure URL with parameters
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const secureUrl = `${baseUrl}/api/secure-media/${encodeURIComponent(mediaPath)}?` +
        `token=${accessToken}&` +
        `expires=${expiresAt.getTime()}&` +
        `userId=${userId}&` +
        `contentId=${contentId}&` +
        `contentType=${contentType}`;

      // Generate preview URL if content is blurred
      let previewUrl: string | undefined;
      if (options.blur?.enabled) {
        previewUrl = `${secureUrl}&preview=true&blur=${options.blur.intensity || 5}`;
      }

      // Apply watermark if specified
      if (options.watermark) {
        await this.createContentWatermark(contentId, contentType, options.watermark);
      }

      console.log(`[PremiumProtection] Generated secure URL successfully`);

      return {
        success: true,
        secureUrl,
        previewUrl,
        accessToken,
        expiresAt
      };

    } catch (error) {
      console.error('[PremiumProtection] Error generating secure media URL:', error);
      return {
        success: false,
        error: 'Failed to generate secure media URL'
      };
    }
  }

  /**
   * Verify access token for secure media requests
   */
  static async verifyMediaAccessToken(
    token: string,
    userId: string,
    contentId: string,
    contentType: string
  ): Promise<{ valid: boolean; reason?: string }> {
    try {
      // Decrypt and verify token
      const tokenData = this.decryptAccessToken(token);
      
      if (!tokenData) {
        return { valid: false, reason: 'Invalid token format' };
      }

      // Verify token data
      if (tokenData.userId !== userId || 
          tokenData.contentId !== contentId || 
          tokenData.contentType !== contentType) {
        return { valid: false, reason: 'Token data mismatch' };
      }

      // Check if token has expired
      if (tokenData.expiresAt < Date.now()) {
        return { valid: false, reason: 'Token has expired' };
      }

      // Additional verification - check if user still has access
      const { data: accessCheck } = await this.supabaseClient.rpc('check_content_access', {
        p_user_id: userId,
        p_content_id: contentId,
        p_content_type: contentType
      });

      // Type guard for accessCheck result
      const typedAccessCheck = accessCheck as { hasAccess?: boolean } | null;
      if (!typedAccessCheck?.hasAccess) {
        return { valid: false, reason: 'Access revoked' };
      }

      return { valid: true };

    } catch (error) {
      console.error('[PremiumProtection] Error verifying access token:', error);
      return { valid: false, reason: 'Token verification failed' };
    }
  }

  /**
   * Apply content encryption
   */
  static async encryptContent(
    content: Buffer,
    contentId: string,
    contentType: string
  ): Promise<{ encryptedContent: Buffer; encryptionKey: string }> {
    try {
      // Generate random encryption key
      const encryptionKey = crypto.randomBytes(32).toString('hex');
      
      // Create cipher with IV
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(this.ENCRYPTION_ALGORITHM, Buffer.from(encryptionKey, 'hex'), iv);
      
      // Encrypt content
      const encryptedContent = Buffer.concat([
        iv, // Prepend IV to encrypted content
        cipher.update(content),
        cipher.final()
      ]);

      // Store encryption key in database (encrypted with master key)
      const encryptedKey = this.encryptWithMasterKey(encryptionKey);
      
      await this.supabaseClient.from('content_encryption_keys').upsert({
        content_id: contentId,
        content_type: contentType,
        encryption_key: encryptedKey,
        algorithm: this.ENCRYPTION_ALGORITHM
      });

      return { encryptedContent, encryptionKey };

    } catch (error) {
      console.error('[PremiumProtection] Error encrypting content:', error);
      throw new Error('Content encryption failed');
    }
  }

  /**
   * Decrypt content
   */
  static async decryptContent(
    encryptedContent: Buffer,
    contentId: string,
    contentType: string
  ): Promise<Buffer> {
    try {
      // Get encryption key from database
      const { data: keyData } = await this.supabaseClient
        .from('content_encryption_keys')
        .select('encryption_key, algorithm')
        .eq('content_id', contentId)
        .eq('content_type', contentType)
        .single();

      if (!keyData) {
        throw new Error('Encryption key not found');
      }

      // Decrypt the key
      const encryptionKey = this.decryptWithMasterKey(keyData.encryption_key);
      
      // Extract IV from encrypted content
      const iv = encryptedContent.slice(0, 16);
      const encrypted = encryptedContent.slice(16);
      
      // Create decipher
      const decipher = crypto.createDecipheriv(keyData.algorithm, Buffer.from(encryptionKey, 'hex'), iv);
      
      // Decrypt content
      const decryptedContent = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);

      return decryptedContent;

    } catch (error) {
      console.error('[PremiumProtection] Error decrypting content:', error);
      throw new Error('Content decryption failed');
    }
  }

  /**
   * Create content watermark
   */
  static async createContentWatermark(
    contentId: string,
    contentType: string,
    watermarkOptions: {
      type: 'text' | 'logo' | 'pattern';
      text?: string;
      position?: string;
      opacity?: number;
    }
  ): Promise<void> {
    try {
      await this.supabaseClient.from('content_watermarks').upsert({
        content_id: contentId,
        content_type: contentType,
        watermark_type: watermarkOptions.type,
        watermark_data: {
          text: watermarkOptions.text,
          logo_url: watermarkOptions.type === 'logo' ? '/assets/watermark-logo.png' : undefined
        },
        position: watermarkOptions.position || 'bottom-right',
        opacity: watermarkOptions.opacity || 0.5
      });

    } catch (error) {
      console.error('[PremiumProtection] Error creating watermark:', error);
      throw new Error('Watermark creation failed');
    }
  }

  /**
   * Generate content preview (blurred/truncated version)
   */
  static generateContentPreview(
    originalContent: any,
    previewType: 'blur' | 'truncate' | 'mosaic' = 'blur',
    intensity: number = 5
  ): any {
    try {
      switch (previewType) {
        case 'blur':
          return {
            ...originalContent,
            media_urls: originalContent.media_urls?.map((url: string) => 
              `${url}?blur=${intensity}&watermark=preview`
            ),
            content_text: originalContent.content_text ? 
              originalContent.content_text.substring(0, 100) + '... [Premium Content - Unlock to Continue]' : 
              undefined,
            isPreview: true,
            previewType: 'blur'
          };

        case 'truncate':
          return {
            ...originalContent,
            content_text: originalContent.content_text ? 
              originalContent.content_text.substring(0, 50) + '...' : 
              undefined,
            media_urls: [], // Remove all media for truncated preview
            isPreview: true,
            previewType: 'truncate'
          };

        case 'mosaic':
          return {
            ...originalContent,
            media_urls: originalContent.media_urls?.map((url: string) => 
              `${url}?mosaic=${intensity}&watermark=preview`
            ),
            isPreview: true,
            previewType: 'mosaic'
          };

        default:
          return originalContent;
      }

    } catch (error) {
      console.error('[PremiumProtection] Error generating preview:', error);
      return originalContent;
    }
  }

  /**
   * Log content sharing attempt
   */
  static async logContentSharing(
    contentId: string,
    contentType: string,
    userId: string,
    sharingMethod: string,
    sharedTo?: string,
    blocked: boolean = false,
    blockReason?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      await this.supabaseClient.from('content_sharing_logs').insert({
        content_id: contentId,
        content_type: contentType,
        user_id: userId,
        shared_to: sharedTo,
        sharing_method: sharingMethod,
        blocked,
        block_reason: blockReason,
        ip_address: ipAddress,
        user_agent: userAgent
      });

    } catch (error) {
      console.error('[PremiumProtection] Error logging content sharing:', error);
      // Don't throw error as this is just logging
    }
  }

  /**
   * Check if content sharing is allowed
   */
  static async checkSharingPermissions(
    contentId: string,
    contentType: string,
    userId: string,
    sharingMethod: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    try {
      // Get content details to check sharing restrictions
      let content: any = null;
      
      switch (contentType) {
        case 'post':
          const { data: postData } = await this.supabaseClient
            .from('posts')
            .select('is_premium, sharing_allowed, download_allowed')
            .eq('id', contentId)
            .single();
          content = postData;
          break;
        case 'highlight':
          const { data: highlightData } = await this.supabaseClient
            .from('tiphighlights')
            .select('is_premium, sharing_allowed, download_allowed')
            .eq('id', contentId)
            .single();
          content = highlightData;
          break;
        case 'tipsnap':
          const { data: tipsnapData } = await this.supabaseClient
            .from('tipsnaps')
            .select('is_premium, sharing_allowed, download_allowed')
            .eq('id', contentId)
            .single();
          content = tipsnapData;
          break;
        default:
          return { allowed: false, reason: 'Invalid content type' };
      }

      if (!content) {
        return { allowed: false, reason: 'Content not found' };
      }

      // Check if sharing is explicitly disabled
      if (content.sharing_allowed === false) {
        return { allowed: false, reason: 'Sharing disabled by creator' };
      }

      // Check specific sharing method restrictions
      if (sharingMethod === 'download' && content.download_allowed === false) {
        return { allowed: false, reason: 'Downloads disabled for this content' };
      }

      // Premium content has additional restrictions
      if (content.is_premium) {
        // Check if user has purchased/subscribed to the content
        const { data: hasAccess } = await this.supabaseClient.rpc('check_content_access', {
          p_user_id: userId,
          p_content_id: contentId,
          p_content_type: contentType
        });

        // Type guard for hasAccess result
        const typedHasAccess = hasAccess as { hasAccess?: boolean } | null;
        if (!typedHasAccess?.hasAccess) {
          return { allowed: false, reason: 'No access to premium content' };
        }

        // Additional restrictions for premium content sharing
        if (['email', 'social_media'].includes(sharingMethod)) {
          return { allowed: false, reason: 'Premium content sharing restricted' };
        }
      }

      return { allowed: true };

    } catch (error) {
      console.error('[PremiumProtection] Error checking sharing permissions:', error);
      return { allowed: false, reason: 'Permission check failed' };
    }
  }

  /**
   * Private helper methods
   */
  private static generateAccessToken(
    userId: string,
    contentId: string,
    contentType: string,
    expiresIn: number = 24 // hours
  ): string {
    const tokenData = {
      userId,
      contentId,
      contentType,
      issuedAt: Date.now(),
      expiresAt: Date.now() + (expiresIn * 60 * 60 * 1000)
    };

    return this.encryptWithMasterKey(JSON.stringify(tokenData));
  }

  private static decryptAccessToken(token: string): any {
    try {
      const decryptedData = this.decryptWithMasterKey(token);
      return JSON.parse(decryptedData);
    } catch {
      return null;
    }
  }

  private static encryptWithMasterKey(data: string): string {
    const iv = crypto.randomBytes(16);
    const key = crypto.scryptSync(this.MASTER_KEY, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  private static decryptWithMasterKey(encryptedData: string): string {
    const parts = encryptedData.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    const key = crypto.scryptSync(this.MASTER_KEY, 'salt', 32);
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  /**
   * Cleanup expired access tokens and encryption keys
   */
  static async cleanupExpiredContent(): Promise<void> {
    try {
      // Clean up expired encryption keys
      await this.supabaseClient
        .from('content_encryption_keys')
        .delete()
        .lt('expires_at', new Date().toISOString());

      // Clean up old access logs (keep last 90 days)
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      await this.supabaseClient
        .from('content_access_logs')
        .delete()
        .lt('created_at', ninetyDaysAgo.toISOString());

      console.log('[PremiumProtection] Cleanup completed successfully');

    } catch (error) {
      console.error('[PremiumProtection] Error during cleanup:', error);
    }
  }

  /**
   * Get content protection analytics
   */
  static async getProtectionAnalytics(
    creatorId: string,
    timeframeDays: number = 30
  ): Promise<{
    totalProtectedContent: number;
    accessAttempts: number;
    blockedAttempts: number;
    sharingAttempts: number;
    blockedSharing: number;
    topAccessMethods: Array<{ method: string; count: number }>;
  }> {
    try {
      const startDate = new Date(Date.now() - timeframeDays * 24 * 60 * 60 * 1000);

      // This would need to be implemented with proper queries
      // For now, returning placeholder structure
      return {
        totalProtectedContent: 0,
        accessAttempts: 0,
        blockedAttempts: 0,
        sharingAttempts: 0,
        blockedSharing: 0,
        topAccessMethods: []
      };

    } catch (error) {
      console.error('[PremiumProtection] Error getting protection analytics:', error);
      return {
        totalProtectedContent: 0,
        accessAttempts: 0,
        blockedAttempts: 0,
        sharingAttempts: 0,
        blockedSharing: 0,
        topAccessMethods: []
      };
    }
  }
}
