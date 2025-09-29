import supabase from '../utils/supabase/client';

/**
 * Subscription Access Service
 * Handles subscription-based access to premium content
 */

export interface SubscriptionAccessRequest {
  postId: string;
  userId: string;
}

export interface SubscriptionAccessResponse {
  hasAccess: boolean;
  message: string;
  subscriptionType?: 'active' | 'expired' | 'none';
  subscriptionDetails?: {
    id: string;
    status: string;
    expiresAt?: string;
    plan: string;
  };
}

export interface SubscriptionPostSettings {
  postId: string;
  includeInSubscription: boolean;
  subscriptionTier?: 'basic' | 'premium' | 'all';
  freePreview?: boolean;
  previewLength?: number; // in characters for text, seconds for video
}

class SubscriptionAccessService {
  /**
   * Check if user has subscription access to a post
   */
  static async checkSubscriptionAccess(
    postId: string,
    userId: string
  ): Promise<SubscriptionAccessResponse> {
    try {
      // Get post details and creator info
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select(`
          id,
          user_id,
          is_premium,
          pay_per_post_price,
          include_in_subscription,
          subscription_tier,
          free_preview,
          preview_length
        `)
        .eq('id', postId)
        .single();

      if (postError || !post) {
        return {
          hasAccess: false,
          message: 'Post not found',
          subscriptionType: 'none'
        };
      }

      // If post is not premium, access is granted
      if (!post.is_premium) {
        return {
          hasAccess: true,
          message: 'Access granted (free post)',
          subscriptionType: 'none'
        };
      }

      // If user is the post owner, access is granted
      if (post.user_id === userId) {
        return {
          hasAccess: true,
          message: 'Access granted (owner)',
          subscriptionType: 'none'
        };
      }

      // Check if post is included in subscription
      if (!post.include_in_subscription) {
        return {
          hasAccess: false,
          message: 'This premium post is not included in subscriptions',
          subscriptionType: 'none'
        };
      }

      // Check user's subscription to the creator

      const { data: subscriptions, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select(`
          id,
          status,
          expires_at,
          plan,
          subscription_tier
        `)
        .eq('subscriber_id', userId)
        .eq('creator_id', post.user_id);

      const subscription = Array.isArray(subscriptions) && subscriptions.length > 0 ? subscriptions[0] : null;

      if (subscriptionError && subscriptionError.code !== 'PGRST116') {
        console.error('Error checking subscription:', subscriptionError);
        return {
          hasAccess: false,
          message: 'Error checking subscription status',
          subscriptionType: 'none'
        };
      }

      if (!subscription) {
        return {
          hasAccess: false,
          message: 'No subscription found. Subscribe to access this content.',
          subscriptionType: 'none'
        };
      }

      // Defensive: check subscription has expected properties (not a SelectQueryError)
      if (
        typeof subscription !== 'object' ||
        subscription === null ||
        Array.isArray(subscription) ||
        typeof (subscription as any).status === 'undefined' ||
        typeof (subscription as any).id === 'undefined' ||
        typeof (subscription as any).expires_at === 'undefined' ||
        typeof (subscription as any).plan === 'undefined'
      ) {
        return {
          hasAccess: false,
          message: 'Subscription record is invalid (schema mismatch)',
          subscriptionType: 'none'
        };
      }
      // Type assertion: subscription is now the expected type
      type SubscriptionRow = { id: string; status: string; expires_at: string; plan: string; subscription_tier?: string };
      const safeSubscription = subscription as SubscriptionRow;

      // Check subscription status
  if (safeSubscription.status !== 'active') {
        return {
          hasAccess: false,
          message: 'Your subscription is not active',
          subscriptionType: 'expired',
          subscriptionDetails: {
            id: safeSubscription.id,
            status: safeSubscription.status,
            expiresAt: safeSubscription.expires_at,
            plan: safeSubscription.plan
          }
        };
      }

      // Check if subscription has expired
  if (safeSubscription.expires_at && new Date(safeSubscription.expires_at) < new Date()) {
        return {
          hasAccess: false,
          message: 'Your subscription has expired',
          subscriptionType: 'expired',
          subscriptionDetails: {
            id: safeSubscription.id,
            status: safeSubscription.status,
            expiresAt: safeSubscription.expires_at,
            plan: safeSubscription.plan
          }
        };
      }

      // Check subscription tier compatibility
      if (post.subscription_tier && post.subscription_tier !== 'all') {
        const userTier = safeSubscription.subscription_tier || 'basic';
        const requiredTier = post.subscription_tier;
        const tierLevels = { basic: 1, premium: 2 };
        const userTierLevel = tierLevels[userTier as keyof typeof tierLevels] || 0;
        const requiredTierLevel = tierLevels[requiredTier as keyof typeof tierLevels] || 0;
        if (userTierLevel < requiredTierLevel) {
          return {
            hasAccess: false,
            message: `This content requires a ${requiredTier} subscription`,
            subscriptionType: 'active',
            subscriptionDetails: {
              id: safeSubscription.id,
              status: safeSubscription.status,
              expiresAt: safeSubscription.expires_at,
              plan: safeSubscription.plan
            }
          };
        }
      }

      return {
        hasAccess: true,
        message: 'Access granted via subscription',
        subscriptionType: 'active',
        subscriptionDetails: {
          id: safeSubscription.id,
          status: safeSubscription.status,
          expiresAt: safeSubscription.expires_at,
          plan: safeSubscription.plan
        }
      };
    } catch (error) {
      console.error('Error in checkSubscriptionAccess:', error);
      return {
        hasAccess: false,
        message: 'Error checking subscription access',
        subscriptionType: 'none'
      };
    }
  }

  /**
   * Get free preview content for subscription posts
   */
  static async getFreePreview(
    postId: string,
    userId: string
  ): Promise<{
    hasPreview: boolean;
    previewContent?: string;
    previewMediaUrls?: string[];
    message: string;
  }> {
    try {
      // Get post details
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select(`
          id,
          user_id,
          is_premium,
          content_text,
          media_urls,
          free_preview,
          preview_length,
          include_in_subscription
        `)
        .eq('id', postId)
        .single();

      if (postError || !post) {
        return { hasPreview: false, message: 'Post not found' };
      }

      // If post is not premium, return full content
      if (!post.is_premium) {
        return {
          hasPreview: true,
    previewContent: post.content_text === null ? undefined : post.content_text,
    previewMediaUrls: post.media_urls === null ? undefined : post.media_urls,
          message: 'Full content available'
        };
      }

      // If user is the post owner, return full content
      if (post.user_id === userId) {
        return {
          hasPreview: true,
    previewContent: post.content_text === null ? undefined : post.content_text,
    previewMediaUrls: post.media_urls === null ? undefined : post.media_urls,
          message: 'Full content available (owner)'
        };
      }

      // Check if user has subscription access
      const subscriptionAccess = await this.checkSubscriptionAccess(postId, userId);
      if (subscriptionAccess.hasAccess) {
        return {
          hasPreview: true,
    previewContent: post.content_text === null ? undefined : post.content_text,
    previewMediaUrls: post.media_urls === null ? undefined : post.media_urls,
          message: 'Full content available via subscription'
        };
      }

      // Check if post has free preview enabled
      if (!post.free_preview) {
        return { hasPreview: false, message: 'No free preview available' };
      }

      // Generate preview content
      let previewContent = '';
      let previewMediaUrls: string[] = [];

      if (post.content_text) {
        const previewLength = post.preview_length || 150; // Default 150 characters
        previewContent = post.content_text.substring(0, previewLength);
        if (post.content_text.length > previewLength) {
          previewContent += '...';
        }
      }

      // For media, we could implement thumbnail generation or first few seconds
      // For now, we'll return empty array for media previews
      if (post.media_urls && post.media_urls.length > 0) {
        // TODO: Implement media preview generation
        previewMediaUrls = [];
      }

      return {
        hasPreview: true,
        previewContent,
        previewMediaUrls,
        message: 'Free preview available'
      };
    } catch (error) {
      console.error('Error in getFreePreview:', error);
      return { hasPreview: false, message: 'Error generating preview' };
    }
  }

  /**
   * Update subscription settings for a post
   */
  static async updateSubscriptionSettings(
    postId: string,
    userId: string,
    settings: Partial<SubscriptionPostSettings>
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Verify user owns the post
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('id, user_id')
        .eq('id', postId)
        .eq('user_id', userId)
        .single();

      if (postError || !post) {
        return { success: false, message: 'Post not found or access denied' };
      }

      // Update post with subscription settings
      const updateData: any = {};
      
      if (settings.includeInSubscription !== undefined) {
        updateData.include_in_subscription = settings.includeInSubscription;
      }
      
      if (settings.subscriptionTier !== undefined) {
        updateData.subscription_tier = settings.subscriptionTier;
      }
      
      if (settings.freePreview !== undefined) {
        updateData.free_preview = settings.freePreview;
      }
      
      if (settings.previewLength !== undefined) {
        updateData.preview_length = settings.previewLength;
      }

      const { error: updateError } = await supabase
        .from('posts')
        .update(updateData)
        .eq('id', postId);

      if (updateError) {
        console.error('Error updating subscription settings:', updateError);
        return { success: false, message: 'Failed to update subscription settings' };
      }

      return { success: true, message: 'Subscription settings updated successfully' };
    } catch (error) {
      console.error('Error in updateSubscriptionSettings:', error);
      return { success: false, message: 'Error updating subscription settings' };
    }
  }

  /**
   * Get subscription statistics for a creator
   */
  static async getSubscriptionStats(
    creatorId: string,
    startDate?: string,
    endDate?: string
  ): Promise<{
    totalSubscribers: number;
    activeSubscribers: number;
    expiredSubscribers: number;
    subscriptionRevenue: number;
    topPosts: Array<{ postId: string; accessCount: number }>;
  }> {
    try {
      let query = supabase
        .from('subscriptions')
        .select('*')
        .eq('creator_id', creatorId);

      if (startDate) {
        query = query.gte('created_at', startDate);
      }
      
      if (endDate) {
        query = query.lte('created_at', endDate);
      }

      const { data: subscriptions, error } = await query;

      if (error) {
        console.error('Error fetching subscription stats:', error);
        return {
          totalSubscribers: 0,
          activeSubscribers: 0,
          expiredSubscribers: 0,
          subscriptionRevenue: 0,
          topPosts: []
        };
      }

      const totalSubscribers = subscriptions?.length || 0;
      const activeSubscribers = subscriptions?.filter(sub => sub.status === 'active').length || 0;
      const expiredSubscribers = subscriptions?.filter(sub => sub.status === 'expired').length || 0;
      
      const subscriptionRevenue = subscriptions?.reduce((total, sub) => {
  return total + (sub.price || 0);
      }, 0) || 0;

      // Get creator's post IDs first
      const { data: creatorPosts } = await supabase
        .from('posts')
        .select('id')
        .eq('user_id', creatorId);

      const creatorPostIds = creatorPosts?.map(post => post.id) || [];

      // Get top posts by subscription access
      const { data: accessLogs } = await supabase
        .from('premium_post_audit_log')
        .select('post_id')
        .eq('action', 'access')
        .in('post_id', creatorPostIds);

      const postAccessCounts = accessLogs?.reduce((acc, item) => {
        if (item.post_id !== null) {
          acc[item.post_id] = (acc[item.post_id] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>) || {};

      const topPosts = Object.entries(postAccessCounts)
        .map(([postId, accessCount]) => ({ postId, accessCount }))
        .sort((a, b) => b.accessCount - a.accessCount)
        .slice(0, 10);

      return {
        totalSubscribers,
        activeSubscribers,
        expiredSubscribers,
        subscriptionRevenue,
        topPosts
      };
    } catch (error) {
      console.error('Error in getSubscriptionStats:', error);
      return {
        totalSubscribers: 0,
        activeSubscribers: 0,
        expiredSubscribers: 0,
        subscriptionRevenue: 0,
        topPosts: []
      };
    }
  }

  /**
   * Check if user can access post via subscription (simplified check)
   */
  static async hasSubscriptionAccess(
    postId: string,
    userId: string
  ): Promise<boolean> {
    const result = await this.checkSubscriptionAccess(postId, userId);
    return result.hasAccess;
  }
}

export default SubscriptionAccessService;
