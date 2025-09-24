import { supabase } from '../supabase/client';

export interface ContentPaywall {
  id: string;
  content_type: 'post' | 'photo' | 'tiphighlight' | 'profile_section';
  content_id: string;
  creator_id: string;
  access_type: 'subscription' | 'tip' | 'both';
  minimum_tip_amount: number;
  subscription_required: boolean;
  is_active: boolean;
  title?: string;
  description?: string;
  preview_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContentAccessGrant {
  id: string;
  user_id: string;
  paywall_id: string;
  access_method: 'subscription' | 'tip' | 'creator';
  tip_amount: number;
  transaction_id?: string;
  granted_at: string;
  expires_at?: string;
  is_active: boolean;
}

export interface PaywallAnalytics {
  id: string;
  paywall_id: string;
  view_count: number;
  unlock_attempts: number;
  successful_unlocks: number;
  tip_unlocks: number;
  subscription_unlocks: number;
  total_tip_revenue: number;
  date: string;
}

export interface PaywallCheckResult {
  hasAccess: boolean;
  paywall?: ContentPaywall;
  accessGrant?: ContentAccessGrant;
  requiresSubscription: boolean;
  requiresTip: boolean;
  minimumTipAmount: number;
}

export class PaywallService {
  // Check if user has access to content
  static async checkContentAccess(
    contentType: string,
    contentId: string,
    userId?: string
  ): Promise<PaywallCheckResult> {
    try {
      // Get paywall info for this content
      const { data: paywall, error: paywallError } = await supabase
        .from('content_paywalls')
        .select('*')
        .eq('content_type', contentType)
        .eq('content_id', contentId)
        .eq('is_active', true)
        .single();

      if (paywallError || !paywall) {
        // No paywall = free content
        return {
          hasAccess: true,
          requiresSubscription: false,
          requiresTip: false,
          minimumTipAmount: 0
        };
      }

      // Track view
      await this.trackPaywallView(paywall.id);

      // If no user, definitely no access
      if (!userId) {
        return {
          hasAccess: false,
          paywall,
          requiresSubscription: paywall.subscription_required,
          requiresTip: ['tip', 'both'].includes(paywall.access_type),
          minimumTipAmount: paywall.minimum_tip_amount
        };
      }

      // If user is the creator, they always have access
      if (userId === paywall.creator_id) {
        return {
          hasAccess: true,
          paywall,
          requiresSubscription: false,
          requiresTip: false,
          minimumTipAmount: 0
        };
      }

      // Check for explicit access grant
      const { data: accessGrant, error: grantError } = await supabase
        .from('content_access_grants')
        .select('*')
        .eq('user_id', userId)
        .eq('paywall_id', paywall.id)
        .eq('is_active', true)
        .single();

      if (!grantError && accessGrant) {
        // Check if grant is still valid
        if (!accessGrant.expires_at || new Date(accessGrant.expires_at) > new Date()) {
          return {
            hasAccess: true,
            paywall,
            accessGrant,
            requiresSubscription: false,
            requiresTip: false,
            minimumTipAmount: 0
          };
        }
      }

      // Check subscription access if required
      if (paywall.subscription_required) {
        const { data: subscription, error: subError } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('subscriber_id', userId)
          .eq('creator_id', paywall.creator_id)
          .eq('status', 'active')
          .single();

        if (!subError && subscription) {
          return {
            hasAccess: true,
            paywall,
            requiresSubscription: false,
            requiresTip: false,
            minimumTipAmount: 0
          };
        }
      }

      // No access
      return {
        hasAccess: false,
        paywall,
        requiresSubscription: paywall.subscription_required,
        requiresTip: ['tip', 'both'].includes(paywall.access_type),
        minimumTipAmount: paywall.minimum_tip_amount
      };

    } catch (error) {
      console.error('Error checking content access:', error);
      // Fail open - allow access if error
      return {
        hasAccess: true,
        requiresSubscription: false,
        requiresTip: false,
        minimumTipAmount: 0
      };
    }
  }

  // Create a paywall for content
  static async createPaywall(paywall: Partial<ContentPaywall>): Promise<ContentPaywall> {
    const { data, error } = await supabase
      .from('content_paywalls')
      .insert(paywall)
      .select()
      .single();

    if (error) {
      console.error('Error creating paywall:', error);
      throw error;
    }

    return data;
  }

  // Update a paywall
  static async updatePaywall(id: string, updates: Partial<ContentPaywall>): Promise<ContentPaywall> {
    const { data, error } = await supabase
      .from('content_paywalls')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating paywall:', error);
      throw error;
    }

    return data;
  }

  // Delete a paywall
  static async deletePaywall(id: string): Promise<void> {
    const { error } = await supabase
      .from('content_paywalls')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting paywall:', error);
      throw error;
    }
  }

  // Grant access via tip
  static async grantTipAccess(
    contentType: string,
    contentId: string,
    tipAmount: number
  ): Promise<{ success: boolean; message: string; newBalance?: number }> {
    try {
      const { data, error } = await supabase
        .rpc('grant_tip_access', {
          p_content_type: contentType,
          p_content_id: contentId,
          p_tip_amount: tipAmount
        });

      if (error) {
        console.error('Error granting tip access:', error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error granting tip access:', error);
      throw error;
    }
  }

  // Get user's access grants
  static async getUserAccessGrants(userId: string): Promise<ContentAccessGrant[]> {
    const { data, error } = await supabase
      .from('content_access_grants')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('granted_at', { ascending: false });

    if (error) {
      console.error('Error fetching user access grants:', error);
      throw error;
    }

    return data || [];
  }

  // Get creator's paywalls
  static async getCreatorPaywalls(creatorId: string): Promise<ContentPaywall[]> {
    const { data, error } = await supabase
      .from('content_paywalls')
      .select('*')
      .eq('creator_id', creatorId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching creator paywalls:', error);
      throw error;
    }

    return data || [];
  }

  // Get paywall analytics
  static async getPaywallAnalytics(paywallId: string, days = 30): Promise<PaywallAnalytics[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .from('paywall_analytics')
      .select('*')
      .eq('paywall_id', paywallId)
      .gte('date', startDate.toISOString().split('T')[0])
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching paywall analytics:', error);
      throw error;
    }

    return data || [];
  }

  // Get creator analytics summary
  static async getCreatorAnalyticsSummary(creatorId: string) {
    const paywalls = await this.getCreatorPaywalls(creatorId);
    
    if (paywalls.length === 0) {
      return {
        totalPaywalls: 0,
        totalViews: 0,
        totalUnlocks: 0,
        totalRevenue: 0,
        conversionRate: 0
      };
    }

    const paywallIds = paywalls.map(p => p.id);
    
    const { data: analytics, error } = await supabase
      .from('paywall_analytics')
      .select('*')
      .in('paywall_id', paywallIds);

    if (error) {
      console.error('Error fetching creator analytics:', error);
      return {
        totalPaywalls: paywalls.length,
        totalViews: 0,
        totalUnlocks: 0,
        totalRevenue: 0,
        conversionRate: 0
      };
    }

    const summary = analytics?.reduce(
      (acc, curr) => ({
        totalViews: acc.totalViews + curr.view_count,
        totalUnlocks: acc.totalUnlocks + curr.successful_unlocks,
        totalRevenue: acc.totalRevenue + curr.total_tip_revenue
      }),
      { totalViews: 0, totalUnlocks: 0, totalRevenue: 0 }
    ) || { totalViews: 0, totalUnlocks: 0, totalRevenue: 0 };

    return {
      totalPaywalls: paywalls.length,
      ...summary,
      conversionRate: summary.totalViews > 0 ? (summary.totalUnlocks / summary.totalViews) * 100 : 0
    };
  }

  // Track paywall view
  static async trackPaywallView(paywallId: string): Promise<void> {
    try {
      await supabase.rpc('track_paywall_view', { p_paywall_id: paywallId });
    } catch (error) {
      console.error('Error tracking paywall view:', error);
      // Non-critical, don't throw
    }
  }

  // Track unlock attempt
  static async trackUnlockAttempt(paywallId: string): Promise<void> {
    try {
      await supabase.rpc('track_unlock_attempt', { p_paywall_id: paywallId });
    } catch (error) {
      console.error('Error tracking unlock attempt:', error);
      // Non-critical, don't throw
    }
  }

  // Get content access status (optimized for UI)
  static async getContentAccessStatus(
    contents: Array<{ type: string; id: string }>,
    userId?: string
  ): Promise<{ [key: string]: PaywallCheckResult }> {
    const results: { [key: string]: PaywallCheckResult } = {};

    // Batch check all content
    for (const content of contents) {
      const key = `${content.type}:${content.id}`;
      results[key] = await this.checkContentAccess(content.type, content.id, userId);
    }

    return results;
  }

  // Get creator's paywalls
  static async getCreatorPaywalls(creatorId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('content_paywalls')
        .select('*')
        .eq('creator_id', creatorId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching creator paywalls:', error);
        return [];
      }

      // Transform data to match component interface
      return (data || []).map(paywall => ({
        id: paywall.id,
        content_type: paywall.content_type,
        content_id: paywall.content_id,
        unlock_type: paywall.access_type,
        tip_amount: paywall.minimum_tip_amount,
        is_active: paywall.is_active,
        created_at: paywall.created_at,
        content_title: paywall.title
      }));
    } catch (error) {
      console.error('Error in getCreatorPaywalls:', error);
      return [];
    }
  }

  // Get creator analytics
  static async getCreatorAnalytics(creatorId: string): Promise<any> {
    try {
      const paywalls = await this.getCreatorPaywalls(creatorId);
      
      if (paywalls.length === 0) {
        return {
          total_views: 0,
          total_unlocks: 0,
          conversion_rate: 0,
          total_revenue: 0,
          subscription_unlocks: 0,
          tip_unlocks: 0
        };
      }

      const paywallIds = paywalls.map(p => p.id);
      
      const { data: analytics, error } = await supabase
        .from('paywall_analytics')
        .select('*')
        .in('paywall_id', paywallIds);

      if (error) {
        console.error('Error fetching analytics:', error);
        return {
          total_views: 0,
          total_unlocks: 0,
          conversion_rate: 0,
          total_revenue: 0,
          subscription_unlocks: 0,
          tip_unlocks: 0
        };
      }

      const summary = analytics?.reduce(
        (acc, curr) => ({
          total_views: acc.total_views + curr.view_count,
          total_unlocks: acc.total_unlocks + curr.successful_unlocks,
          total_revenue: acc.total_revenue + curr.total_tip_revenue,
          subscription_unlocks: acc.subscription_unlocks + curr.subscription_unlocks,
          tip_unlocks: acc.tip_unlocks + curr.tip_unlocks
        }),
        { 
          total_views: 0, 
          total_unlocks: 0, 
          total_revenue: 0,
          subscription_unlocks: 0,
          tip_unlocks: 0
        }
      ) || { 
        total_views: 0, 
        total_unlocks: 0, 
        total_revenue: 0,
        subscription_unlocks: 0,
        tip_unlocks: 0
      };

      return {
        ...summary,
        conversion_rate: summary.total_views > 0 ? (summary.total_unlocks / summary.total_views) * 100 : 0
      };
    } catch (error) {
      console.error('Error in getCreatorAnalytics:', error);
      return {
        total_views: 0,
        total_unlocks: 0,
        conversion_rate: 0,
        total_revenue: 0,
        subscription_unlocks: 0,
        tip_unlocks: 0
      };
    }
  }

  // Update paywall
  static async updatePaywall(paywallId: string, updates: any): Promise<any> {
    try {
      const { data, error } = await supabase
        .from('content_paywalls')
        .update(updates)
        .eq('id', paywallId)
        .select()
        .single();

      if (error) {
        console.error('Error updating paywall:', error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error in updatePaywall:', error);
      throw error;
    }
  }

  // Delete paywall
  static async deletePaywall(paywallId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('content_paywalls')
        .delete()
        .eq('id', paywallId);

      if (error) {
        console.error('Error deleting paywall:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error in deletePaywall:', error);
      throw error;
    }
  }
}

export default PaywallService;
