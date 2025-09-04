/**
 * Creator Analytics Service
 * Provides real-time creator statistics and analytics
 * Created: January 3, 2025
 */

import { supabase } from '../supabase/client';
import { ProfileViewService } from './profileViewService';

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

      // Get profile views from the new tracking system
      const profileViewsStats = await ProfileViewService.getProfileViewSummary(creatorId);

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

      // Calculate revenue metrics
      const totalRevenue = revenueData?.reduce((sum, t) => {
        if (['tip', 'subscription'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      // Calculate monthly revenue (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const monthlyRevenue = revenueData?.reduce((sum, t) => {
        const transactionDate = new Date(t.created_at);
        if (transactionDate >= thirtyDaysAgo && ['tip', 'subscription'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      // Calculate tips
      const tips = revenueData?.filter(t => t.type === 'tip') || [];
      const totalTips = tips.length;
      const averageTipAmount = totalTips > 0 
        ? tips.reduce((sum, t) => sum + (t.amount || 0), 0) / totalTips 
        : 0;

      // Calculate profile views from tracking system
      const profileViews = profileViewsStats?.totalViews || 0;

      // Calculate growth rate (simplified - compare last 30 days to previous 30 days)
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      
      const previousMonthRevenue = revenueData?.reduce((sum, t) => {
        const transactionDate = new Date(t.created_at);
        if (transactionDate >= sixtyDaysAgo && transactionDate < thirtyDaysAgo && ['tip', 'subscription'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      const growthRate = previousMonthRevenue > 0 
        ? ((monthlyRevenue - previousMonthRevenue) / previousMonthRevenue) * 100 
        : 0;

      return {
        totalRevenue,
        monthlyRevenue,
        activeSubscribers: activeSubscribers || 0,
        profileViews,
        growthRate: Math.round(growthRate * 10) / 10, // Round to 1 decimal place
        totalTips,
        averageTipAmount: Math.round(averageTipAmount * 100) / 100, // Round to 2 decimal places
        totalPosts: totalPosts || 0,
        premiumPosts: premiumPosts || 0,
        freePosts: (totalPosts || 0) - (premiumPosts || 0)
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
        freePosts: 0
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
      const { data: transactions, error } = await supabase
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

      return (transactions || []).map(t => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        created_at: t.created_at,
        from_user: t.profiles?.username || 'Unknown'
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

      const { data: subscriptions, error } = await supabase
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

      (subscriptions || []).forEach(sub => {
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

      const { data: transactions, error } = await supabase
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

      (transactions || []).forEach(t => {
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
   * Get comprehensive creator analytics
   */
  static async getCreatorAnalytics(creatorId: string): Promise<CreatorAnalytics> {
    try {
      const [stats, recentTransactions, subscriberGrowth, revenueGrowth] = await Promise.all([
        this.getCreatorStats(creatorId),
        this.getRecentTransactions(creatorId, 10),
        this.getSubscriberGrowth(creatorId),
        this.getRevenueGrowth(creatorId)
      ]);

      return {
        stats,
        recentTransactions,
        subscriberGrowth,
        revenueGrowth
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
          freePosts: 0
        },
        recentTransactions: [],
        subscriberGrowth: [],
        revenueGrowth: []
      };
    }
  }
}
