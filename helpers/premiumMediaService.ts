import supabase from '../utils/supabase/client';

/**
 * Premium Media Service
 * Handles secure serving of premium content with signed URLs and access validation
 */

export interface MediaAccessRequest {
  postId: string;
  mediaUrl: string;
  userId: string;
}

export interface MediaAccessResponse {
  success: boolean;
  signedUrl?: string;
  message: string;
  expiresAt?: string;
}

export interface PremiumMediaInfo {
  postId: string;
  mediaUrls: string[];
  isPremium: boolean;
  hasAccess: boolean;
  signedUrls?: string[];
}

class PremiumMediaService {
  /**
   * Generate signed URL for premium media access
   */
  static async generateSignedUrl(
    mediaUrl: string,
    expiresIn: number = 3600 // 1 hour default
  ): Promise<{ signedUrl: string; expiresAt: string } | null> {
    try {
      // Extract bucket and file path from URL
      const urlParts = mediaUrl.split('/');
      const bucketIndex = urlParts.findIndex(part => part === 'storage');
      
      if (bucketIndex === -1 || bucketIndex + 2 >= urlParts.length) {
        throw new Error('Invalid media URL format');
      }
      
      const bucket = urlParts[bucketIndex + 1];
      const filePath = urlParts.slice(bucketIndex + 2).join('/');
      
      // Generate signed URL
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, expiresIn);
      
      if (error) {
        console.error('Error generating signed URL:', error);
        return null;
      }
      
      const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
      
      return {
        signedUrl: data.signedUrl,
        expiresAt
      };
    } catch (error) {
      console.error('Error in generateSignedUrl:', error);
      return null;
    }
  }

  /**
   * Validate user access to premium post media
   */
  static async validatePremiumMediaAccess(
    postId: string,
    userId: string
  ): Promise<{ hasAccess: boolean; message: string }> {
    try {
      // Get post details
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('id, user_id, is_premium, pay_per_post_price')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        return { hasAccess: false, message: 'Post not found' };
      }

      // If not premium, access is granted
      if (!post.is_premium) {
        return { hasAccess: true, message: 'Access granted' };
      }

      // Check if user is the post owner
      if (post.user_id === userId) {
        return { hasAccess: true, message: 'Access granted (owner)' };
      }

      // Check if user purchased the post
      const { data: purchase, error: purchaseError } = await supabase
        .from('post_purchases')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .single();

      if (purchaseError && purchaseError.code !== 'PGRST116') {
        console.error('Error checking purchase:', purchaseError);
        return { hasAccess: false, message: 'Error checking access' };
      }

      if (purchase) {
        return { hasAccess: true, message: 'Access granted (purchased)' };
      }

      // Check if user has active subscription
      const { data: subscription, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select('id')
        .eq('subscriber_id', userId)
        .eq('creator_id', post.user_id)
        .eq('status', 'active')
        .single();

      if (subscriptionError && subscriptionError.code !== 'PGRST116') {
        console.error('Error checking subscription:', subscriptionError);
        return { hasAccess: false, message: 'Error checking access' };
      }

      if (subscription) {
        return { hasAccess: true, message: 'Access granted (subscription)' };
      }

      return { hasAccess: false, message: 'Premium content requires purchase or subscription' };
    } catch (error) {
      console.error('Error in validatePremiumMediaAccess:', error);
      return { hasAccess: false, message: 'Error validating access' };
    }
  }

  /**
   * Get secure media URLs for a post
   */
  static async getSecureMediaUrls(
    postId: string,
    userId: string,
    expiresIn: number = 3600
  ): Promise<MediaAccessResponse> {
    try {
      // Validate access first
      const accessValidation = await this.validatePremiumMediaAccess(postId, userId);
      
      if (!accessValidation.hasAccess) {
        return {
          success: false,
          message: accessValidation.message
        };
      }

      // Get post media URLs
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('media_urls, is_premium')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        return { success: false, message: 'Post not found' };
      }

      if (!post.media_urls || post.media_urls.length === 0) {
        return { success: false, message: 'No media found for this post' };
      }

      // Generate signed URLs for all media
      const signedUrls: string[] = [];
      const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

      for (const mediaUrl of post.media_urls) {
        const signedUrlResult = await this.generateSignedUrl(mediaUrl, expiresIn);
        if (signedUrlResult) {
          signedUrls.push(signedUrlResult.signedUrl);
        }
      }

      if (signedUrls.length === 0) {
        return { success: false, message: 'Failed to generate secure URLs' };
      }

      // Log media access for audit
      await this.logMediaAccess(postId, userId, 'access', {
        mediaCount: signedUrls.length,
        expiresAt
      });

      return {
        success: true,
        signedUrl: signedUrls[0], // Return first URL for backward compatibility
        message: 'Access granted',
        expiresAt
      };
    } catch (error) {
      console.error('Error in getSecureMediaUrls:', error);
      return { success: false, message: 'Error generating secure URLs' };
    }
  }

  /**
   * Get all secure media URLs for a post (returns array)
   */
  static async getAllSecureMediaUrls(
    postId: string,
    userId: string,
    expiresIn: number = 3600
  ): Promise<{ success: boolean; signedUrls?: string[]; message: string; expiresAt?: string }> {
    try {
      // Validate access first
      const accessValidation = await this.validatePremiumMediaAccess(postId, userId);
      
      if (!accessValidation.hasAccess) {
        return {
          success: false,
          message: accessValidation.message
        };
      }

      // Get post media URLs
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('media_urls, is_premium')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        return { success: false, message: 'Post not found' };
      }

      if (!post.media_urls || post.media_urls.length === 0) {
        return { success: false, message: 'No media found for this post' };
      }

      // Generate signed URLs for all media
      const signedUrls: string[] = [];
      const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

      for (const mediaUrl of post.media_urls) {
        const signedUrlResult = await this.generateSignedUrl(mediaUrl, expiresIn);
        if (signedUrlResult) {
          signedUrls.push(signedUrlResult.signedUrl);
        }
      }

      if (signedUrls.length === 0) {
        return { success: false, message: 'Failed to generate secure URLs' };
      }

      // Log media access for audit
      await this.logMediaAccess(postId, userId, 'access', {
        mediaCount: signedUrls.length,
        expiresAt
      });

      return {
        success: true,
        signedUrls,
        message: 'Access granted',
        expiresAt
      };
    } catch (error) {
      console.error('Error in getAllSecureMediaUrls:', error);
      return { success: false, message: 'Error generating secure URLs' };
    }
  }

  /**
   * Check if user has access to premium post media (without generating URLs)
   */
  static async checkPremiumMediaAccess(
    postId: string,
    userId: string
  ): Promise<{ hasAccess: boolean; message: string; isPremium: boolean }> {
    try {
      // Get post details
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('id, user_id, is_premium, pay_per_post_price')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        return { hasAccess: false, message: 'Post not found', isPremium: false };
      }

      const isPremium = post.is_premium;

      // If not premium, access is granted
      if (!isPremium) {
        return { hasAccess: true, message: 'Access granted', isPremium: false };
      }

      // Validate access for premium content
      const accessValidation = await this.validatePremiumMediaAccess(postId, userId);
      
      return {
        hasAccess: accessValidation.hasAccess,
        message: accessValidation.message,
        isPremium: true
      };
    } catch (error) {
      console.error('Error in checkPremiumMediaAccess:', error);
      return { hasAccess: false, message: 'Error checking access', isPremium: false };
    }
  }

  /**
   * Log media access for audit purposes
   */
  private static async logMediaAccess(
    postId: string,
    userId: string,
    action: string,
    details: any
  ): Promise<void> {
    try {
      await supabase
        .from('premium_post_audit_log')
        .insert({
          user_id: userId,
          post_id: postId,
          action: action,
          details: details
        });
    } catch (error) {
      console.error('Error logging media access:', error);
      // Don't throw error as this is just for audit purposes
    }
  }

  /**
   * Encrypt media file content (placeholder for future implementation)
   */
  static async encryptMediaContent(content: Buffer): Promise<Buffer> {
    // TODO: Implement actual encryption
    // For now, return content as-is
    return content;
  }

  /**
   * Decrypt media file content (placeholder for future implementation)
   */
  static async decryptMediaContent(encryptedContent: Buffer): Promise<Buffer> {
    // TODO: Implement actual decryption
    // For now, return content as-is
    return encryptedContent;
  }

  /**
   * Get media access statistics for a creator
   */
  static async getMediaAccessStats(
    creatorId: string,
    startDate?: string,
    endDate?: string
  ): Promise<{
    totalAccess: number;
    uniqueUsers: number;
    topPosts: Array<{ postId: string; accessCount: number }>;
  }> {
    try {
      const { data: creatorPosts } = await supabase
        .from('posts')
        .select('id')
        .eq('user_id', creatorId);
      
      const postIds = creatorPosts?.map(p => p.id) || [];
      
      let query = supabase
        .from('premium_post_audit_log')
        .select('post_id, user_id, created_at')
        .eq('action', 'access');
      
      if (postIds.length > 0) {
        query = query.in('post_id', postIds);
      }

      if (startDate) {
        query = query.gte('created_at', startDate);
      }
      
      if (endDate) {
        query = query.lte('created_at', endDate);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching media access stats:', error);
        return { totalAccess: 0, uniqueUsers: 0, topPosts: [] };
      }

      const totalAccess = data?.length || 0;
      const uniqueUsers = new Set(data?.map(item => item.user_id) || []).size;
      
      // Calculate top posts by access count
      const postAccessCounts = data?.reduce((acc, item) => {
        if (item.post_id !== null) {
          acc[item.post_id] = (acc[item.post_id] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>) || {};

      const topPosts = Object.entries(postAccessCounts)
        .map(([postId, accessCount]) => ({ postId, accessCount }))
        .sort((a, b) => b.accessCount - a.accessCount)
        .slice(0, 10);

      return { totalAccess, uniqueUsers, topPosts };
    } catch (error) {
      console.error('Error in getMediaAccessStats:', error);
      return { totalAccess: 0, uniqueUsers: 0, topPosts: [] };
    }
  }
}

export default PremiumMediaService;
