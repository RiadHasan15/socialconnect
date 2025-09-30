import { supabaseServer } from './supabaseServer';

export interface BasicAnalytics {
  // Simple metrics like Instagram
  totalEarnings: number;
  totalSubscribers: number;
  totalFollowers: number;
  totalTips: number;
  totalTipAmount: number;
  averageTipAmount: number;
  thisMonthEarnings: number;
  thisMonthSubscribers: number;
  thisMonthTips: number;
  profileViews: number;
  premiumPosts: number;
}

export interface AnalyticsData {
  overview: BasicAnalytics;
  recentActivity: {
    date: string;
    earnings: number;
    tips: number;
    subscribers: number;
  }[];
}

export class SimpleAnalyticsService {
  // Get basic analytics for a creator (Instagram-style simple dashboard)
  static async getCreatorAnalytics(creatorId: string): Promise<AnalyticsData> {
    if (!supabaseServer) {
      throw new Error('Supabase not configured');
    }

    try {
      // Get current date for monthly calculations
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const firstDayOfMonthISO = firstDayOfMonth.toISOString();

      // Get total earnings from creator_balances
      const { data: balanceData } = await supabaseServer
        .from('creator_balances')
        .select('available_amount, total_earned')
        .eq('creator_id', creatorId)
        .single();

      // Get subscription count
      const { count: totalSubscribers } = await supabaseServer
        .from('subscriptions')
        .select('*', { count: 'exact' })
        .eq('creator_id', creatorId)
        .eq('status', 'active');

      // Get follower count from profile
      const { data: profileData } = await supabaseServer
        .from('profiles')
        .select('follower_count')
        .eq('id', creatorId)
        .single();

      // Get REAL tip transactions using correct ledger entry types
      const { data: tipData } = await supabaseServer
        .from('ledger_entries')
        .select('amount, created_at, metadata')
        .eq('creator_id', creatorId)
        .eq('type', 'coin_debit')  // Tips are coin_debit entries for creators
        .gt('amount', 0);

      // Get other earnings (commissions, payments, etc.)
      const { data: earningsData } = await supabaseServer
        .from('ledger_entries')
        .select('amount, created_at')
        .eq('creator_id', creatorId)
        .in('type', ['payment_in', 'commission'])
        .gt('amount', 0);

      // Profile views don't exist in current schema - set to 0 until implemented
      const profileViews = 0;

      // Get ACTUAL premium posts count
      let premiumPosts = 0;
      try {
        const { count } = await supabaseServer
          .from('posts')
          .select('*', { count: 'exact' })
          .eq('user_id', creatorId)
          .eq('is_premium', true);
        premiumPosts = count || 0;
      } catch (error) {
        // No premium posts or table issue
        premiumPosts = 0;
      }

      // Calculate tip metrics with REAL data only
      const tipTransactions = tipData || [];
      const otherEarnings = earningsData || [];
      
      // Convert from minor units (pence) to major units (pounds)
      const totalTipAmount = tipTransactions.reduce((sum, tip) => sum + (tip.amount / 100), 0);
      const averageTipAmount = tipTransactions.length > 0 ? totalTipAmount / tipTransactions.length : 0;
      
      const totalOtherEarnings = otherEarnings.reduce((sum, earning) => sum + (earning.amount / 100), 0);

      // Calculate monthly metrics
      const thisMonthTips = tipTransactions.filter(tip => 
        new Date(tip.created_at) >= firstDayOfMonth
      );
      
      const thisMonthTipAmount = thisMonthTips.reduce((sum, tip) => sum + (tip.amount / 100), 0);
      
      const thisMonthEarnings = otherEarnings.filter(earning =>
        new Date(earning.created_at) >= firstDayOfMonth
      );
      
      const thisMonthEarningsAmount = thisMonthEarnings.reduce((sum, earning) => sum + (earning.amount / 100), 0);

      const { count: thisMonthSubscriberCount } = await supabaseServer
        .from('subscriptions')
        .select('*', { count: 'exact' })
        .eq('creator_id', creatorId)
        .eq('status', 'active')
        .gte('created_at', firstDayOfMonthISO);

      // Calculate total earnings from REAL transactions only
      const totalCalculatedEarnings = totalTipAmount + totalOtherEarnings;

      // Build accurate analytics response with REAL data only
      const analytics: AnalyticsData = {
        overview: {
          totalEarnings: Math.max(balanceData?.total_earned || 0, totalCalculatedEarnings),
          totalSubscribers: totalSubscribers || 0,
          totalFollowers: profileData?.follower_count || 0,
          totalTips: tipTransactions.length,
          totalTipAmount: Math.round(totalTipAmount * 100) / 100, // Round to 2 decimal places
          averageTipAmount: Math.round(averageTipAmount * 100) / 100, // Round to 2 decimal places
          thisMonthEarnings: Math.round((thisMonthTipAmount + thisMonthEarningsAmount) * 100) / 100,
          thisMonthSubscribers: thisMonthSubscriberCount || 0,
          thisMonthTips: thisMonthTips.length,
          profileViews: profileViews,
          premiumPosts: premiumPosts
        },
        recentActivity: [] // Keep it simple for now - just overview stats
      };

      return analytics;
    } catch (error) {
      console.error('Error fetching creator analytics:', error);
      throw error;
    }
  }

  // Get simple platform analytics for admin (basic metrics only)
  static async getPlatformAnalytics(): Promise<any> {
    if (!supabaseServer) {
      throw new Error('Supabase not configured');
    }

    try {
      // Total users
      const { count: totalUsers } = await supabaseServer
        .from('profiles')
        .select('*', { count: 'exact' });

      // Total creators
      const { count: totalCreators } = await supabaseServer
        .from('profiles')
        .select('*', { count: 'exact' })
        .eq('is_creator', true);

      // Total revenue from ledger
      const { data: revenueData } = await supabaseServer
        .from('ledger_entries')
        .select('amount')
        .eq('type', 'commission');

      const totalRevenue = revenueData?.reduce((sum, entry) => sum + (entry.amount || 0), 0) || 0;

      return {
        totalUsers: totalUsers || 0,
        totalCreators: totalCreators || 0,
        totalRevenue,
        // Keep it simple - just basic counts
      };
    } catch (error) {
      console.error('Error fetching platform analytics:', error);
      throw error;
    }
  }
}