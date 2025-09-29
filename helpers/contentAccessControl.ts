/**
 * Content Access Control Service
 * Server-side content access verification and premium protection
 * Handles subscription status, pay-per-post purchases, and content unlock logic
 */

import supabase from '../utils/supabase/client';

export interface ContentAccessResult {
  hasAccess: boolean;
  accessType: 'free' | 'subscription' | 'purchase' | 'creator_own' | 'admin';
  reason?: string;
  requiresPayment?: boolean;
  paymentAmount?: number;
  subscriptionRequired?: boolean;
  expiresAt?: Date;
}

export interface ContentAccessRequest {
  userId: string;
  contentId: string;
  contentType: 'post' | 'media' | 'message' | 'highlight' | 'tipsnap';
  creatorId?: string;
}

export class ContentAccessControlService {
  private static supabaseClient = supabase;

  /**
   * Main content access verification function
   */
  static async verifyContentAccess(request: ContentAccessRequest): Promise<ContentAccessResult> {
    console.log(`[ContentAccess] Verifying access for user ${request.userId} to content ${request.contentId}`);

    try {
      // Step 1: Get content details
      const contentDetails = await this.getContentDetails(request.contentId, request.contentType);
      
      if (!contentDetails) {
        return {
          hasAccess: false,
          accessType: 'free',
          reason: 'Content not found'
        };
      }

      // Step 2: Check if user is the creator (full access)
      if (request.userId === contentDetails.creator_id) {
        return {
          hasAccess: true,
          accessType: 'creator_own',
          reason: 'User is the content creator'
        };
      }

      // Step 3: Check if user is admin (full access)
      const isAdmin = await this.checkAdminStatus(request.userId);
      if (isAdmin) {
        return {
          hasAccess: true,
          accessType: 'admin',
          reason: 'User has admin privileges'
        };
      }

      // Step 4: Check if content is free
      if (!contentDetails.is_premium && !contentDetails.requires_subscription) {
        return {
          hasAccess: true,
          accessType: 'free',
          reason: 'Content is publicly available'
        };
      }

      // Step 5: Check subscription access
      if (contentDetails.requires_subscription || contentDetails.subscription_tier) {
        const subscriptionAccess = await this.checkSubscriptionAccess(
          request.userId,
          contentDetails.creator_id,
          contentDetails.subscription_tier
        );

        if (subscriptionAccess.hasAccess) {
          return subscriptionAccess;
        }
      }

      // Step 6: Check pay-per-post purchase
      if (contentDetails.is_premium && contentDetails.pay_per_post_price) {
        const purchaseAccess = await this.checkPurchaseAccess(
          request.userId,
          request.contentId,
          request.contentType
        );

        if (purchaseAccess.hasAccess) {
          return purchaseAccess;
        }

        // Content requires purchase
        return {
          hasAccess: false,
          accessType: 'purchase',
          reason: 'Content requires payment to unlock',
          requiresPayment: true,
          paymentAmount: contentDetails.pay_per_post_price,
          subscriptionRequired: contentDetails.requires_subscription
        };
      }

      // Step 7: Check if subscription is required
      if (contentDetails.requires_subscription) {
        return {
          hasAccess: false,
          accessType: 'subscription',
          reason: 'Content requires active subscription',
          subscriptionRequired: true
        };
      }

      // Default: deny access
      return {
        hasAccess: false,
        accessType: 'free',
        reason: 'Access denied'
      };

    } catch (error) {
      console.error('[ContentAccess] Error verifying content access:', error);
      return {
        hasAccess: false,
        accessType: 'free',
        reason: 'System error during access verification'
      };
    }
  }

  /**
   * Get content details from database
   */
  private static async getContentDetails(contentId: string, contentType: string): Promise<any> {
    let query;
    let tableName;

    switch (contentType) {
      case 'post':
        tableName = 'posts';
        query = this.supabaseClient
          .from('posts')
          .select(`
            id,
            author_id,
            is_premium,
            pay_per_post_price,
            requires_subscription,
            subscription_tier,
            created_at
          `)
          .eq('id', contentId)
          .single();
        break;

      case 'highlight':
        tableName = 'tiphighlights';
        query = this.supabaseClient
          .from('tiphighlights')
          .select(`
            id,
            creator_id,
            is_premium,
            pay_per_post_price,
            requires_subscription,
            subscription_tier,
            created_at
          `)
          .eq('id', contentId)
          .single();
        break;

      case 'tipsnap':
        tableName = 'tipsnaps';
        query = this.supabaseClient
          .from('tipsnaps')
          .select(`
            id,
            creator_id,
            is_premium,
            pay_per_post_price,
            requires_subscription,
            subscription_tier,
            created_at
          `)
          .eq('id', contentId)
          .single();
        break;

      default:
        return null;
    }

    const { data, error } = await query;
    
    if (error) {
      console.error(`[ContentAccess] Error fetching ${contentType} details:`, error);
      return null;
    }

    // Normalize field names
    return {
      id: data.id,
      creator_id: data.author_id || data.creator_id,
      is_premium: data.is_premium || false,
      pay_per_post_price: data.pay_per_post_price || 0,
      requires_subscription: data.requires_subscription || false,
      subscription_tier: data.subscription_tier,
      created_at: data.created_at
    };
  }

  /**
   * Check if user has admin status
   */
  private static async checkAdminStatus(userId: string): Promise<boolean> {
    const { data: userProfile } = await this.supabaseClient
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single();

    return userProfile?.is_admin === true;
  }

  /**
   * Check subscription access
   */
  private static async checkSubscriptionAccess(
    userId: string,
    creatorId: string,
    requiredTier?: string
  ): Promise<ContentAccessResult> {
    const { data: subscription } = await this.supabaseClient
      .from('subscriptions')
      .select('id, status, plan, expires_at, created_at')
      .eq('subscriber_id', userId)
      .eq('creator_id', creatorId)
      .eq('status', 'active')
      .single();



    // Defensive: check if subscription is a valid object and not an error
    if (
      !subscription ||
      typeof subscription !== 'object' ||
      Array.isArray(subscription) ||
      'code' in subscription ||
      'message' in subscription ||
      !('expires_at' in subscription)
    ) {
      return {
        hasAccess: false,
        accessType: 'subscription',
        reason: 'No active subscription found',
        subscriptionRequired: true
      };
    }

    // At this point, subscription is the expected type
    const typedSubscription = subscription as { expires_at?: string; plan?: string };

    // Check if subscription has expired
    if (typedSubscription.expires_at && new Date(typedSubscription.expires_at) < new Date()) {
      return {
        hasAccess: false,
        accessType: 'subscription',
        reason: 'Subscription has expired',
        subscriptionRequired: true
      };
    }

    // Check tier requirements if specified
    if (requiredTier && typedSubscription.plan !== requiredTier) {
      return {
        hasAccess: false,
        accessType: 'subscription',
        reason: `Content requires ${requiredTier} subscription tier`,
        subscriptionRequired: true
      };
    }

    return {
      hasAccess: true,
      accessType: 'subscription',
      reason: 'Active subscription found',
      expiresAt: typedSubscription.expires_at ? new Date(typedSubscription.expires_at) : undefined
    };
  }

  /**
   * Check purchase access
   */
  private static async checkPurchaseAccess(
    userId: string,
    contentId: string,
    contentType: string
  ): Promise<ContentAccessResult> {
    const { data: purchase } = await this.supabaseClient
      .from('content_purchases')
      .select('id, amount, created_at, expires_at')
      .eq('user_id', userId)
      .eq('content_id', contentId)
      .eq('content_type', contentType)
      .eq('status', 'completed')
      .single();

    if (!purchase) {
      return {
        hasAccess: false,
        accessType: 'purchase',
        reason: 'Content not purchased'
      };
    }

    // Check if purchase has expired (for time-limited content)
    if (purchase.expires_at && new Date(purchase.expires_at) < new Date()) {
      return {
        hasAccess: false,
        accessType: 'purchase',
        reason: 'Purchase has expired'
      };
    }

    return {
      hasAccess: true,
      accessType: 'purchase',
      reason: 'Content previously purchased',
      expiresAt: purchase.expires_at ? new Date(purchase.expires_at) : undefined
    };
  }

  /**
   * Bulk content access verification for feeds and lists
   */
  static async verifyBulkContentAccess(
    userId: string,
    contentItems: Array<{
      id: string;
      type: 'post' | 'media' | 'highlight' | 'tipsnap';
      creatorId: string;
    }>
  ): Promise<Record<string, ContentAccessResult>> {
    const results: Record<string, ContentAccessResult> = {};

    // Get user's active subscriptions
    const { data: subscriptions } = await this.supabaseClient
      .from('subscriptions')
      .select('creator_id, plan, expires_at')
      .eq('subscriber_id', userId)
      .eq('status', 'active');

    // Get user's purchases
    const { data: purchases } = await this.supabaseClient
      .from('content_purchases')
      .select('content_id, content_type')
      .eq('user_id', userId)
      .eq('status', 'completed');

    // Check admin status once
    const isAdmin = await this.checkAdminStatus(userId);

    for (const item of contentItems) {
      // Quick checks
      if (item.creatorId === userId) {
        results[item.id] = {
          hasAccess: true,
          accessType: 'creator_own',
          reason: 'User is the content creator'
        };
        continue;
      }

      if (isAdmin) {
        results[item.id] = {
          hasAccess: true,
          accessType: 'admin',
          reason: 'User has admin privileges'
        };
        continue;
      }

      // Check subscription - ensure subscriptions is a valid array
      if (Array.isArray(subscriptions)) {
        const subscription = subscriptions.find(s => 
          s && typeof s === 'object' && 'creator_id' in s && (s as any).creator_id === item.creatorId
        ) as { creator_id: string; expires_at?: string } | undefined;
        
        if (subscription && (!subscription.expires_at || new Date(subscription.expires_at) > new Date())) {
          results[item.id] = {
            hasAccess: true,
            accessType: 'subscription',
            reason: 'Active subscription found'
          };
          continue;
        }
      }

      // Check purchase
      const purchase = purchases?.find(p => p.content_id === item.id && p.content_type === item.type);
      if (purchase) {
        results[item.id] = {
          hasAccess: true,
          accessType: 'purchase',
          reason: 'Content previously purchased'
        };
        continue;
      }

      // Need full verification for remaining items
      results[item.id] = await this.verifyContentAccess({
        userId,
        contentId: item.id,
        contentType: item.type,
        creatorId: item.creatorId
      });
    }

    return results;
  }

  /**
   * Create content unlock/purchase record
   */
  static async createContentPurchase(
    userId: string,
    contentId: string,
    contentType: string,
    amount: number,
    transactionId: string
  ): Promise<{ success: boolean; purchaseId?: string; error?: string }> {
    try {
      const { data: purchase, error } = await this.supabaseClient
        .from('content_purchases')
        .insert({
          user_id: userId,
          content_id: contentId,
          content_type: contentType,
          amount: amount,
          transaction_id: transactionId,
          status: 'completed',
          purchased_at: new Date().toISOString()
        })
        .select('id')
        .single();

      if (error) {
        console.error('[ContentAccess] Error creating content purchase:', error);
        return {
          success: false,
          error: 'Failed to record content purchase'
        };
      }

      return {
        success: true,
        purchaseId: purchase.id
      };

    } catch (error) {
      console.error('[ContentAccess] Error in createContentPurchase:', error);
      return {
        success: false,
        error: 'System error creating content purchase'
      };
    }
  }

  /**
   * Log content access attempts for analytics
   */
  static async logContentAccess(
    userId: string,
    contentId: string,
    contentType: string,
    accessResult: ContentAccessResult,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      await this.supabaseClient.from('content_access_logs').insert({
        user_id: userId,
        content_id: contentId,
        content_type: contentType,
        access_granted: accessResult.hasAccess,
        access_type: accessResult.accessType,
        reason: accessResult.reason,
        ip_address: ipAddress,
        user_agent: userAgent,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('[ContentAccess] Error logging content access:', error);
      // Don't throw error as this is just logging
    }
  }

  /**
   * Get content access statistics for creators
   */
  static async getContentAccessStats(
    creatorId: string,
    timeframe: 'day' | 'week' | 'month' = 'week'
  ): Promise<{
    totalViews: number;
    premiumViews: number;
    subscriptionViews: number;
    purchaseViews: number;
    deniedViews: number;
  }> {
    const startDate = new Date();
    switch (timeframe) {
      case 'day':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }

    const { data: logs } = await this.supabaseClient
      .from('content_access_logs')
      .select('access_granted, access_type')
      .gte('created_at', startDate.toISOString())
      .in('content_id', [
        // This would need to be expanded to get all content IDs for the creator
        // For now, this is a placeholder structure
      ]);

    const stats = {
      totalViews: logs?.length || 0,
      premiumViews: logs?.filter(l => l.access_granted && l.access_type === 'purchase').length || 0,
      subscriptionViews: logs?.filter(l => l.access_granted && l.access_type === 'subscription').length || 0,
      purchaseViews: logs?.filter(l => l.access_granted && l.access_type === 'purchase').length || 0,
      deniedViews: logs?.filter(l => !l.access_granted).length || 0
    };

    return stats;
  }
}
