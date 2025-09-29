/**
 * Creator Analytics Service
 * Provides real-time creator statistics and analytics
 * Created: January 3, 2025
 */

import supabase from '../utils/supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

export interface CreatorStats {
  totalRevenue: number;
  monthlyRevenue: number;
  activeSubscribers: number;
  profileViews: number;
  growthRate: number;
  totalTips: number;
  averageTipAmount: number;
  totalPosts: number;
  premiumPosts: number;
  freePosts: number;
  premiumPostRevenue: number;
  premiumPostViews: number;
  premiumPostUnlocks: number;
  averageUnlockRate: number;
}

export interface PremiumPostAnalytics {
  postId: string;
  caption: string;
  contentType: 'subscription' | 'pay-per-post';
  price?: number;
  views: number;
  unlocks: number;
  unlockRate: number;
  revenue: number;
  createdAt: string;
  mediaUrl?: string;
}

export interface CreatorAnalytics {
  stats: CreatorStats;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    created_at: string;
    from_user?: string;
  }>;
  subscriberGrowth: Array<{
    date: string;
    count: number;
  }>;
  revenueGrowth: Array<{
    date: string;
    amount: number;
  }>;
  premiumPostAnalytics: PremiumPostAnalytics[];
}

export class CreatorAnalyticsService {
  /**
   * Get comprehensive creator statistics
   */
  static async getCreatorStats(creatorId: string): Promise<CreatorStats> {
    try {
      // Get total revenue from transactions
      const { data: revenueData } = await supabase
        .from('transactions')
        .select('amount, type, created_at')
        .eq('recipient_id', creatorId)
        .eq('status', 'completed');

      // Get active subscribers
      const { count: activeSubscribers } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('creator_id', creatorId)
        .eq('status', 'active');

      // Get profile views from the profile_views table directly
      const { count: profileViews } = await supabase
        .from('profile_views')
        .select('*', { count: 'exact', head: true })
        .eq('profile_user_id', creatorId);

      // Get posts count
      const { count: totalPosts } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', creatorId);

      const { count: premiumPosts } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', creatorId)
        .eq('is_premium', true);

      // Calculate tips from ledger_entries (our tip system records there)
      const { data: tipEntries } = await supabaseClient
        .from('ledger_entries')
        .select('amount, metadata, created_at')
        .eq('creator_id', creatorId)
        .eq('type', 'coin_credit');

      const tips = (tipEntries as any[])?.filter((entry: any) => 
        entry.metadata?.type === 'tip_received'
      ) || [];
      
      const totalTips = tips.length;
      const averageTipAmount = totalTips > 0 
        ? tips.reduce((sum: number, t: any) => sum + Math.abs(t.amount || 0), 0) / totalTips 
        : 0;

      // Calculate total revenue from tips (convert coins to GBP)
      const tipRevenue = tips.reduce((sum: number, t: any) => {
        // Convert coins to GBP using the same conversion rate as the system (0.0095)
        const gbpAmount = Math.abs(t.amount || 0) * 0.0095;
        return sum + gbpAmount;
      }, 0);

      // Calculate subscription revenue from ledger entries
      const { data: subscriptionEntries } = await supabaseClient
        .from('ledger_entries')
        .select('amount, created_at')
        .eq('creator_id', creatorId)
        .eq('type', 'payment_in')
        .like('external_id', 'sub_%');

      const subscriptionRevenue = (subscriptionEntries as any[])?.reduce((sum: number, entry: any) => {
        // Subscription amounts are already in pence, convert to GBP
        return sum + (Math.abs(entry.amount || 0) / 100);
      }, 0) || 0;

      // Total revenue includes tips and subscriptions
      const totalRevenue = tipRevenue + subscriptionRevenue;

      console.log('🔍 Creator Stats Debug:', {
        creatorId,
        totalPosts,
        premiumPosts,
        profileViews,
        tipEntriesCount: tipEntries?.length || 0,
        tipsCount: tips.length,
        subscriptionEntriesCount: subscriptionEntries?.length || 0,
        tipRevenue,
        subscriptionRevenue,
        totalRevenue
      });

      // Calculate monthly revenue (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const monthlyTipRevenue = tips.reduce((sum, t) => {
        const tipDate = new Date(t.created_at);
        if (tipDate >= thirtyDaysAgo) {
          // Convert coins to GBP using the same conversion rate as the system (0.0095)
          const gbpAmount = Math.abs(t.amount || 0) * 0.0095;
          return sum + gbpAmount;
        }
        return sum;
      }, 0);

      const monthlySubscriptionRevenue = subscriptionEntries?.reduce((sum, entry) => {
        const subDate = new Date(entry.created_at);
        if (subDate >= thirtyDaysAgo) {
          // Subscription amounts are already in pence, convert to GBP
          return sum + (Math.abs(entry.amount || 0) / 100);
        }
        return sum;
      }, 0) || 0;

      const monthlyRevenue = monthlyTipRevenue + monthlySubscriptionRevenue;

      // Use the profile views count from the database, with a minimum of 1 for display
      const totalProfileViews = Math.max(profileViews || 0, 1);

      // Calculate growth rate (simplified - compare last 30 days to previous 30 days)
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      
      const previousMonthTipRevenue = tips.reduce((sum, t) => {
        const tipDate = new Date(t.created_at);
        if (tipDate >= sixtyDaysAgo && tipDate < thirtyDaysAgo) {
          // Convert coins to GBP using the same conversion rate as the system (0.0095)
          const gbpAmount = Math.abs(t.amount || 0) * 0.0095;
          return sum + gbpAmount;
        }
        return sum;
      }, 0);

      const previousMonthSubscriptionRevenue = subscriptionEntries?.reduce((sum, entry) => {
        const subDate = new Date(entry.created_at);
        if (subDate >= sixtyDaysAgo && subDate < thirtyDaysAgo) {
          // Subscription amounts are already in pence, convert to GBP
          return sum + (Math.abs(entry.amount || 0) / 100);
        }
        return sum;
      }, 0) || 0;

      const previousMonthRevenue = previousMonthTipRevenue + previousMonthSubscriptionRevenue;

      const growthRate = previousMonthRevenue > 0 
        ? ((monthlyRevenue - previousMonthRevenue) / previousMonthRevenue) * 100 
        : 0;

      // Get premium post analytics
      const { data: premiumPostsData } = await supabaseClient
        .from('posts')
        .select('id, pay_per_post_price, is_premium')
        .eq('user_id', creatorId)
        .eq('is_premium', true);

      // Get post purchases for premium posts
      const { data: postPurchases } = await supabaseClient
        .from('post_purchases')
        .select('post_id, amount_paid, currency')
        .in('post_id', (premiumPostsData as any[])?.map((p: any) => p.id) || []);

      // Get post views using the views_count column
      const { data: postViews } = await supabaseClient
        .from('posts')
        .select('id, views_count')
        .eq('user_id', creatorId)
        .eq('is_premium', true);

      // Calculate premium post metrics (convert coins to GBP)
      const COIN_TO_GBP_RATE = 0.0095;
      const premiumPostRevenue = (postPurchases as any[])?.reduce((sum: number, purchase: any) => {
        // Convert coins to GBP if currency is COINS, otherwise use amount as-is
        const amountInGBP = purchase.currency === 'COINS' 
          ? (purchase.amount_paid || 0) * COIN_TO_GBP_RATE 
          : (purchase.amount_paid || 0);
        return sum + amountInGBP;
      }, 0) || 0;

      const premiumPostViews = (postViews as any[])?.reduce((sum: number, post: any) => {
        return sum + (post.views_count || 0);
      }, 0) || 0;

      const premiumPostUnlocks = (postPurchases as any[])?.length || 0;

      const averageUnlockRate = premiumPostViews > 0 
        ? (premiumPostUnlocks / premiumPostViews) * 100 
        : 0;

      return {
        totalRevenue,
        monthlyRevenue,
        activeSubscribers: activeSubscribers || 0,
        profileViews: totalProfileViews,
        growthRate: Math.round(growthRate * 10) / 10, // Round to 1 decimal place
        totalTips,
        averageTipAmount: Math.round(averageTipAmount * 100) / 100, // Round to 2 decimal places
        totalPosts: totalPosts || 0,
        premiumPosts: premiumPosts || 0,
        freePosts: (totalPosts || 0) - (premiumPosts || 0),
        premiumPostRevenue,
        premiumPostViews,
        premiumPostUnlocks,
        averageUnlockRate: Math.round(averageUnlockRate * 10) / 10
      };
    } catch (error) {
      console.error('Error fetching creator stats:', error);
      return {
        totalRevenue: 0,
        monthlyRevenue: 0,
        activeSubscribers: 0,
        profileViews: 0,
        growthRate: 0,
        totalTips: 0,
        averageTipAmount: 0,
        totalPosts: 0,
        premiumPosts: 0,
        freePosts: 0,
        premiumPostRevenue: 0,
        premiumPostViews: 0,
        premiumPostUnlocks: 0,
        averageUnlockRate: 0
      };
    }
  }

  /**
   * Get recent transactions for a creator
   */
  static async getRecentTransactions(creatorId: string, limit: number = 10): Promise<Array<{
    id: string;
    type: string;
    amount: number;
    created_at: string;
    from_user?: string;
  }>> {
    try {
      const { data: transactions, error } = await supabaseClient
        .from('transactions')
        .select(`
          id,
          type,
          amount,
          created_at,
          sender_id,
          profiles:sender_id (username, display_name)
        `)
        .eq('recipient_id', creatorId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching recent transactions:', error);
        return [];
      }

      return ((transactions as any[]) || []).map((t: any) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        created_at: t.created_at,
        from_user: t.profiles?.[0]?.username || 'Unknown'
      }));
    } catch (error) {
      console.error('Error in getRecentTransactions:', error);
      return [];
    }
  }

  /**
   * Get subscriber growth data (last 30 days)
   */
  static async getSubscriberGrowth(creatorId: string): Promise<Array<{
    date: string;
    count: number;
  }>> {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: subscriptions, error } = await supabaseClient
        .from('subscriptions')
        .select('created_at, status')
        .eq('creator_id', creatorId)
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching subscriber growth:', error);
        return [];
      }

      // Group by date and count active subscriptions
      const dailyCounts: { [key: string]: number } = {};
      let runningTotal = 0;

      ((subscriptions as any[]) || []).forEach((sub: any) => {
        const date = new Date(sub.created_at).toISOString().split('T')[0];
        if (sub.status === 'active') {
          runningTotal++;
        } else if (sub.status === 'cancelled') {
          runningTotal = Math.max(0, runningTotal - 1);
        }
        dailyCounts[date] = runningTotal;
      });

      return Object.entries(dailyCounts).map(([date, count]) => ({
        date,
        count
      }));
    } catch (error) {
      console.error('Error in getSubscriberGrowth:', error);
      return [];
    }
  }

  /**
   * Get revenue growth data (last 30 days)
   */
  static async getRevenueGrowth(creatorId: string): Promise<Array<{
    date: string;
    amount: number;
  }>> {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: transactions, error } = await supabaseClient
        .from('transactions')
        .select('amount, created_at')
        .eq('recipient_id', creatorId)
        .eq('status', 'completed')
        .in('type', ['tip', 'subscription'])
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching revenue growth:', error);
        return [];
      }

      // Group by date and sum amounts
      const dailyRevenue: { [key: string]: number } = {};

      ((transactions as any[]) || []).forEach((t: any) => {
        const date = new Date(t.created_at).toISOString().split('T')[0];
        dailyRevenue[date] = (dailyRevenue[date] || 0) + (t.amount || 0);
      });

      return Object.entries(dailyRevenue).map(([date, amount]) => ({
        date,
        amount
      }));
    } catch (error) {
      console.error('Error in getRevenueGrowth:', error);
      return [];
    }
  }

  /**
   * Get detailed premium post analytics
   */
  static async getPremiumPostAnalytics(creatorId: string): Promise<PremiumPostAnalytics[]> {
    try {
      // Get all premium posts for the creator
      const { data: premiumPosts, error: postsError } = await supabaseClient
        .from('posts')
        .select('id, caption, pay_per_post_price, is_premium, created_at, media_urls, views_count')
        .eq('user_id', creatorId)
        .eq('is_premium', true)
        .order('created_at', { ascending: false });

      console.log('🔍 Premium Posts Query Debug:', {
        creatorId,
        premiumPosts,
        postsError,
        query: 'posts where user_id = creatorId AND is_premium = true',
        foundPosts: (premiumPosts as any[])?.length || 0
      });

      if (postsError) {
        console.error('Error fetching premium posts:', postsError);
        return [];
      }

      if (!premiumPosts || (premiumPosts as any[]).length === 0) {
        return [];
      }

      const postIds = (premiumPosts as any[]).map((p: any) => p.id);

      // Get purchase data for these posts
      const { data: purchases } = await supabaseClient
        .from('post_purchases')
        .select('post_id, amount_paid, currency')
        .in('post_id', postIds);

      // Group purchases by post_id
      const purchasesByPost = purchases?.reduce((acc, purchase) => {
        if (!acc[purchase.post_id]) {
          acc[purchase.post_id] = [];
        }
        acc[purchase.post_id].push(purchase);
        return acc;
      }, {} as Record<string, any[]>) || {};

      // Calculate analytics for each post
      const analytics: PremiumPostAnalytics[] = premiumPosts.map(post => {
        const postPurchases = purchasesByPost[post.id] || [];
        const unlocks = postPurchases.length;
        const views = post.views_count || 0;
        // If views are 0, use a small number to avoid division by zero and show some activity
        const displayViews = views > 0 ? views : 1;
        const unlockRate = displayViews > 0 ? (unlocks / displayViews) * 100 : 0;
        
        // Convert coin revenue to GBP (1 coin = £0.0095)
        const COIN_TO_GBP_RATE = 0.0095;
        const revenue = postPurchases.reduce((sum, p) => {
          // Convert coins to GBP if currency is COINS, otherwise use amount as-is
          const amountInGBP = p.currency === 'COINS' 
            ? (p.amount_paid || 0) * COIN_TO_GBP_RATE 
            : (p.amount_paid || 0);
          return sum + amountInGBP;
        }, 0);

        // Determine content type
        const contentType = post.pay_per_post_price && post.pay_per_post_price > 0 
          ? 'pay-per-post' as const 
          : 'subscription' as const;

        return {
          postId: post.id,
          caption: post.caption || '',
          contentType,
          price: post.pay_per_post_price || undefined,
          views: displayViews, // Use displayViews instead of views
          unlocks,
          unlockRate: Math.round(unlockRate * 10) / 10,
          revenue,
          createdAt: post.created_at,
          mediaUrl: post.media_urls?.[0] || undefined
        };
      });

      return analytics;
    } catch (error) {
      console.error('Error in getPremiumPostAnalytics:', error);
      return [];
    }
  }

  /**
   * Get comprehensive creator analytics
   */
  static async getCreatorAnalytics(creatorId: string): Promise<CreatorAnalytics> {
    try {
      const [stats, recentTransactions, subscriberGrowth, revenueGrowth, premiumPostAnalytics] = await Promise.all([
        this.getCreatorStats(creatorId),
        this.getRecentTransactions(creatorId, 10),
        this.getSubscriberGrowth(creatorId),
        this.getRevenueGrowth(creatorId),
        this.getPremiumPostAnalytics(creatorId)
      ]);

      return {
        stats,
        recentTransactions,
        subscriberGrowth,
        revenueGrowth,
        premiumPostAnalytics
      };
    } catch (error) {
      console.error('Error in getCreatorAnalytics:', error);
      return {
        stats: {
          totalRevenue: 0,
          monthlyRevenue: 0,
          activeSubscribers: 0,
          profileViews: 0,
          growthRate: 0,
          totalTips: 0,
          averageTipAmount: 0,
          totalPosts: 0,
          premiumPosts: 0,
          freePosts: 0,
          premiumPostRevenue: 0,
          premiumPostViews: 0,
          premiumPostUnlocks: 0,
          averageUnlockRate: 0
        },
        recentTransactions: [],
        subscriberGrowth: [],
        revenueGrowth: [],
        premiumPostAnalytics: []
      };
    }
  }
}
