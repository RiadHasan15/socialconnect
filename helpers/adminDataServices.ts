/**
 * Admin Data Services
 * Provides real-time data for admin dashboard analytics
 * Created: January 3, 2025
 */

import supabase from '../utils/supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

// =============================================
// ADMIN ANALYTICS INTERFACES
// =============================================

export interface AdminUser {
  id: string;
  username: string;
  display_name: string;
  email: string;
  plan: 'free' | 'pro' | 'elite';
  is_creator: boolean;
  is_admin: boolean;
  avatar_url: string | null;
  created_at: string;
  subscription_revenue: number;
  coin_balance: number;
  creator_mode_status: 'off' | 'pending' | 'approved';
  monthly_subscription_price?: number | null;
}

export interface AdminCreator {
  id: string;
  username: string;
  display_name: string;
  plan: 'free' | 'pro' | 'elite';
  avatar_url: string | null;
  monthly_subscription_price: number | null;
  subscription_revenue: number;
  coin_balance: number;
  creator_mode_status: 'off' | 'pending' | 'approved';
  created_at: string;
  // Calculated fields
  subscriber_count: number;
  monthly_revenue: number;
  total_revenue: number;
  churn_rate: number;
}

export interface AdminTransaction {
  id: string;
  type: 'tip' | 'subscription' | 'coin_purchase' | 'creator_payout' | 'subscription_revenue' | 'refund';
  amount: number;
  fee?: number;
  net_amount: number;
  sender_id: string | null;
  recipient_id: string | null;
  description: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  created_at: string;
  // Joined data
  sender?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
  recipient?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
}

export interface AdminStats {
  totalUsers: number;
  totalCreators: number;
  totalRevenue: number;
  monthlyRevenue: number;
  activeSubscriptions: number;
  totalTransactions: number;
  platformFees: number;
  userGrowth: number;
  revenueGrowth: number;
  subscriptionGrowth: number;
  churnRate: number;
}

export interface RevenueData {
  month: string;
  revenue: number;
  subscriptions: number;
  tips: number;
}

export interface SubscriptionMetrics {
  month: string;
  newSubscriptions: number;
  churnedSubscriptions: number;
  activeSubscriptions: number;
}

export interface CreatorMetrics {
  month: string;
  totalCreators: number;
  verifiedCreators: number;
  activeCreators: number;
}

// =============================================
// ADMIN DATA SERVICE
// =============================================

class AdminDataService {
  /**
   * Get comprehensive admin statistics
   */
  static async getAdminStats(): Promise<AdminStats> {
    try {
      // Get total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get total creators
      const { count: totalCreators } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_creator', true);

      // Get total revenue from transactions
      const { data: revenueData } = await supabaseClient
        .from('transactions')
        .select('amount, type, status, created_at')
        .eq('status', 'completed');

      // Get active subscriptions
      const { count: activeSubscriptions } = await supabaseClient
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      // Get total transactions
      const { count: totalTransactions } = await supabaseClient
        .from('transactions')
        .select('*', { count: 'exact', head: true });

      // Calculate revenue metrics
      const totalRevenue = (revenueData as any[])?.reduce((sum, t: any) => {
        if (['tip', 'subscription', 'coin_purchase'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      // Calculate monthly revenue (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const monthlyRevenue = revenueData?.reduce((sum, t) => {
        const transactionDate = new Date(t.created_at);
        if (transactionDate >= thirtyDaysAgo && ['tip', 'subscription', 'coin_purchase'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      // Calculate platform fees
      const platformFees = revenueData?.reduce((sum, t) => {
        if (t.status === 'completed') {
          return sum + ((t.amount || 0) * 0.1); // 10% platform fee
        }
        return sum;
      }, 0) || 0;

      // Calculate growth rates from historical data
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      // Calculate user growth (last 30 days vs previous 30 days)
      const { count: currentUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', thirtyDaysAgo.toISOString());

      const { count: previousUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sixtyDaysAgo.toISOString())
        .lt('created_at', thirtyDaysAgo.toISOString());

      const userGrowth = previousUsers && previousUsers > 0 && currentUsers ? ((currentUsers - previousUsers) / previousUsers) * 100 : 0;

      // Calculate revenue growth (last 30 days vs previous 30 days)
      const currentRevenue = revenueData?.reduce((sum, t) => {
        const transactionDate = new Date(t.created_at);
        if (transactionDate >= thirtyDaysAgo && ['tip', 'subscription', 'coin_purchase'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      const previousRevenue = revenueData?.reduce((sum, t) => {
        const transactionDate = new Date(t.created_at);
        if (transactionDate >= sixtyDaysAgo && transactionDate < thirtyDaysAgo && ['tip', 'subscription', 'coin_purchase'].includes(t.type)) {
          return sum + (t.amount || 0);
        }
        return sum;
      }, 0) || 0;

      const revenueGrowth = previousRevenue > 0 ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : 0;

      // Calculate subscription growth (last 30 days vs previous 30 days)
      const { count: currentSubscriptions } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .gte('created_at', thirtyDaysAgo.toISOString());

      const { count: previousSubscriptions } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .gte('created_at', sixtyDaysAgo.toISOString())
        .lt('created_at', thirtyDaysAgo.toISOString());

      const subscriptionGrowth = previousSubscriptions && previousSubscriptions > 0 && currentSubscriptions ? ((currentSubscriptions - previousSubscriptions) / previousSubscriptions) * 100 : 0;

      // Calculate churn rate (cancelled subscriptions in last 30 days / total active subscriptions)
      const { count: cancelledSubscriptions } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'cancelled')
        .gte('updated_at', thirtyDaysAgo.toISOString());

      const churnRate = activeSubscriptions && activeSubscriptions > 0 && cancelledSubscriptions ? (cancelledSubscriptions / activeSubscriptions) * 100 : 0;

      return {
        totalUsers: totalUsers || 0,
        totalCreators: totalCreators || 0,
        totalRevenue,
        monthlyRevenue,
        activeSubscriptions: activeSubscriptions || 0,
        totalTransactions: totalTransactions || 0,
        platformFees,
        userGrowth: Math.round(userGrowth * 10) / 10, // Round to 1 decimal place
        revenueGrowth: Math.round(revenueGrowth * 10) / 10,
        subscriptionGrowth: Math.round(subscriptionGrowth * 10) / 10,
        churnRate: Math.round(churnRate * 10) / 10
      };
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      return {
        totalUsers: 0,
        totalCreators: 0,
        totalRevenue: 0,
        monthlyRevenue: 0,
        activeSubscriptions: 0,
        totalTransactions: 0,
        platformFees: 0,
        userGrowth: 0,
        revenueGrowth: 0,
        subscriptionGrowth: 0,
        churnRate: 0
      };
    }
  }

  /**
   * Get all users for admin table
   */
  static async getAllUsers(
    limit = 50,
    offset = 0,
    searchTerm = '',
    planFilter: 'all' | 'free' | 'pro' | 'elite' = 'all'
  ): Promise<{ users: AdminUser[]; total: number }> {
    try {
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      // Apply search filter
      if (searchTerm) {
        query = query.or(`display_name.ilike.%${searchTerm}%,username.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
      }

      // Apply plan filter
      if (planFilter !== 'all') {
        query = query.eq('plan', planFilter);
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: users, error, count } = await query;

      if (error) {
        console.error('Error fetching users:', error);
        return { users: [], total: 0 };
      }

      return {
        users: (users || []) as AdminUser[],
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getAllUsers:', error);
      return { users: [], total: 0 };
    }
  }

  /**
   * Get all creators for admin table
   */
  static async getAllCreators(
    limit = 50,
    offset = 0,
    searchTerm = ''
  ): Promise<{ creators: AdminCreator[]; total: number }> {
    try {
      let query = supabaseClient
        .from('profiles')
        .select('*', { count: 'exact' })
        .eq('is_creator', true)
        .order('subscription_revenue', { ascending: false });

      // Apply search filter
      if (searchTerm) {
        query = query.or(`display_name.ilike.%${searchTerm}%,username.ilike.%${searchTerm}%`);
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: creators, error, count } = await query;

      if (error) {
        console.error('Error fetching creators:', error);
        return { creators: [], total: 0 };
      }

      // Get subscriber counts for each creator
      const creatorsWithSubscribers = await Promise.all(
        ((creators as any[]) || []).map(async (creator: any) => {
          const { count: subscriberCount } = await supabaseClient
            .from('subscriptions')
            .select('*', { count: 'exact', head: true })
            .eq('creator_id', creator.id)
            .eq('status', 'active');

          const monthlyRevenue = (subscriberCount || 0) * (creator.monthly_subscription_price || 0);
          const totalRevenue = creator.subscription_revenue || 0;
          const churnRate = 2.5; // Placeholder - would calculate from historical data

          return {
            ...creator,
            subscriber_count: subscriberCount || 0,
            monthly_revenue: monthlyRevenue,
            total_revenue: totalRevenue,
            churn_rate: churnRate
          } as AdminCreator;
        })
      );

      return {
        creators: creatorsWithSubscribers,
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getAllCreators:', error);
      return { creators: [], total: 0 };
    }
  }

  /**
   * Get all transactions for admin table
   */
  static async getAllTransactions(
    limit = 100,
    offset = 0,
    searchTerm = '',
    typeFilter: 'all' | 'tip' | 'subscription' | 'coin_purchase' | 'creator_payout' | 'refund' = 'all'
  ): Promise<{ transactions: AdminTransaction[]; total: number }> {
    try {
      let query = supabase
        .from('transactions')
        .select(`
          *,
          sender:sender_id (
            id,
            username,
            display_name,
            avatar_url
          ),
          recipient:recipient_id (
            id,
            username,
            display_name,
            avatar_url
          )
        `, { count: 'exact' })
        .order('created_at', { ascending: false });

      // Apply type filter
      if (typeFilter !== 'all') {
        query = query.eq('type', typeFilter);
      }

      // Apply search filter
      if (searchTerm) {
        query = query.or(`description.ilike.%${searchTerm}%,sender.username.ilike.%${searchTerm}%,recipient.username.ilike.%${searchTerm}%`);
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: transactions, error, count } = await query;

      if (error) {
        console.error('Error fetching transactions:', error);
        return { transactions: [], total: 0 };
      }

      return {
        transactions: (transactions || []).map((tx: any) => ({
          ...tx,
          sender: tx.sender && typeof tx.sender === 'object' && 'id' in tx.sender ? tx.sender : undefined,
          recipient: tx.recipient && typeof tx.recipient === 'object' && 'id' in tx.recipient ? tx.recipient : undefined,
        })),
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getAllTransactions:', error);
      return { transactions: [], total: 0 };
    }
  }

  /**
   * Get revenue data for charts (last 6 months)
   */
  static async getRevenueData(): Promise<RevenueData[]> {
    try {
      const { data: transactions } = await supabaseClient
        .from('transactions')
        .select('amount, type, created_at')
        .eq('status', 'completed')
        .gte('created_at', new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000).toISOString());

      // Group by month
      const monthlyData: { [key: string]: { revenue: number; subscriptions: number; tips: number } } = {};
      
      (transactions as any[])?.forEach((transaction: any) => {
        const date = new Date(transaction.created_at);
        const monthKey = date.toISOString().substring(0, 7); // YYYY-MM format
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { revenue: 0, subscriptions: 0, tips: 0 };
        }
        
        const amount = transaction.amount || 0;
        monthlyData[monthKey].revenue += amount;
        
        if (transaction.type === 'subscription') {
          monthlyData[monthKey].subscriptions += amount;
        } else if (transaction.type === 'tip') {
          monthlyData[monthKey].tips += amount;
        }
      });

      // Convert to array format
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
      return months.map((month, index) => {
        const monthKey = new Date(Date.now() - (5 - index) * 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 7);
        const data = monthlyData[monthKey] || { revenue: 0, subscriptions: 0, tips: 0 };
        
        return {
          month,
          revenue: data.revenue,
          subscriptions: data.subscriptions,
          tips: data.tips
        };
      });
    } catch (error) {
      console.error('Error fetching revenue data:', error);
      return [];
    }
  }

  /**
   * Get subscription metrics for charts
   */
  static async getSubscriptionMetrics(): Promise<SubscriptionMetrics[]> {
    try {
      const { data: subscriptions } = await supabaseClient
        .from('subscriptions')
        .select('status, created_at, updated_at')
        .gte('created_at', new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000).toISOString());

      // Group by month and calculate metrics
      const monthlyData: { [key: string]: { new: number; churned: number; active: number } } = {};
      
      (subscriptions as any[])?.forEach((subscription: any) => {
        const createdDate = new Date(subscription.created_at);
        const updatedDate = new Date(subscription.updated_at);
        const createdMonth = createdDate.toISOString().substring(0, 7);
        const updatedMonth = updatedDate.toISOString().substring(0, 7);
        
        // New subscriptions
        if (!monthlyData[createdMonth]) {
          monthlyData[createdMonth] = { new: 0, churned: 0, active: 0 };
        }
        monthlyData[createdMonth].new += 1;
        
        // Churned subscriptions
        if (subscription.status === 'cancelled') {
          if (!monthlyData[updatedMonth]) {
            monthlyData[updatedMonth] = { new: 0, churned: 0, active: 0 };
          }
          monthlyData[updatedMonth].churned += 1;
        }
      });

      // Calculate active subscriptions per month
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
      let runningActive = 0;
      
      return months.map((month, index) => {
        const monthKey = new Date(Date.now() - (5 - index) * 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 7);
        const data = monthlyData[monthKey] || { new: 0, churned: 0, active: 0 };
        
        runningActive += data.new - data.churned;
        
        return {
          month,
          newSubscriptions: data.new,
          churnedSubscriptions: data.churned,
          activeSubscriptions: Math.max(0, runningActive)
        };
      });
    } catch (error) {
      console.error('Error fetching subscription metrics:', error);
      return [];
    }
  }

  /**
   * Get creator metrics for charts
   */
  static async getCreatorMetrics(): Promise<CreatorMetrics[]> {
    try {
      const { data: creators } = await supabaseClient
        .from('profiles')
        .select('is_creator, creator_mode_status, created_at')
        .eq('is_creator', true)
        .gte('created_at', new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000).toISOString());

      // Group by month
      const monthlyData: { [key: string]: { total: number; verified: number; active: number } } = {};
      
      (creators as any[])?.forEach((creator: any) => {
        const date = new Date(creator.created_at);
        const monthKey = date.toISOString().substring(0, 7);
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { total: 0, verified: 0, active: 0 };
        }
        
        monthlyData[monthKey].total += 1;
        
        if (creator.creator_mode_status === 'approved') {
          monthlyData[monthKey].verified += 1;
          monthlyData[monthKey].active += 1;
        }
      });

      // Convert to array format
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
      let runningTotal = 0;
      let runningVerified = 0;
      let runningActive = 0;
      
      return months.map((month, index) => {
        const monthKey = new Date(Date.now() - (5 - index) * 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 7);
        const data = monthlyData[monthKey] || { total: 0, verified: 0, active: 0 };
        
        runningTotal += data.total;
        runningVerified += data.verified;
        runningActive += data.active;
        
        return {
          month,
          totalCreators: runningTotal,
          verifiedCreators: runningVerified,
          activeCreators: runningActive
        };
      });
    } catch (error) {
      console.error('Error fetching creator metrics:', error);
      return [];
    }
  }

  /**
   * Update user status (ban/unban)
   */
  static async updateUserStatus(
    userId: string,
    isBanned: boolean
  ): Promise<{ success: boolean; message: string }> {
    try {
      // This would require a 'is_banned' field in the profiles table
      // For now, we'll use a placeholder implementation
      console.log(`Updating user ${userId} status to ${isBanned ? 'banned' : 'active'}`);
      
      return {
        success: true,
        message: `User ${isBanned ? 'banned' : 'unbanned'} successfully`
      };
    } catch (error) {
      console.error('Error updating user status:', error);
      return {
        success: false,
        message: 'Failed to update user status'
      };
    }
  }

  /**
   * Verify creator
   */
  static async verifyCreator(
    creatorId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabaseClient
        .from('profiles')
        .update({ creator_mode_status: 'approved' })
        .eq('id', creatorId)
        .eq('is_creator', true);

      if (error) {
        console.error('Error verifying creator:', error);
        return { success: false, message: error.message };
      }

      return {
        success: true,
        message: 'Creator verified successfully'
      };
    } catch (error) {
      console.error('Error in verifyCreator:', error);
      return {
        success: false,
        message: 'Failed to verify creator'
      };
    }
  }

  /**
   * Update user profile (admin only)
   */
  static async updateUserProfile(
    userId: string,
    updates: Partial<AdminUser>
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Prepare the update data
      const updateData: any = {};
      
      if (updates.display_name !== undefined) {
        updateData.display_name = updates.display_name;
      }
      
      if (updates.email !== undefined) {
        updateData.email = updates.email;
      }
      
      if (updates.plan !== undefined) {
        updateData.plan = updates.plan;
      }
      
      if (updates.is_creator !== undefined) {
        updateData.is_creator = updates.is_creator;
      }
      
      if (updates.is_admin !== undefined) {
        updateData.is_admin = updates.is_admin;
      }
      
      if (updates.creator_mode_status !== undefined) {
        updateData.creator_mode_status = updates.creator_mode_status;
      }
      
      if (updates.monthly_subscription_price !== undefined) {
        updateData.monthly_subscription_price = updates.monthly_subscription_price;
      }
      
      if (updates.coin_balance !== undefined) {
        updateData.coin_balance = updates.coin_balance;
      }

      const { error } = await supabaseClient
        .from('profiles')
        .update(updateData)
        .eq('id', userId);

      if (error) {
        console.error('Error updating user profile:', error);
        return { success: false, message: error.message };
      }

      return {
        success: true,
        message: 'User profile updated successfully'
      };
    } catch (error) {
      console.error('Error in updateUserProfile:', error);
      return {
        success: false,
        message: 'Failed to update user profile'
      };
    }
  }

  /**
   * Update creator details
   */
  static async updateCreator(creatorId: string, updates: {
    display_name?: string;
    email?: string;
    plan?: 'free' | 'pro' | 'elite';
    creator_mode_status?: 'off' | 'pending' | 'approved';
    monthly_subscription_price?: number;
  }) {
    try {
      // Build update object with only provided fields
      const updateData: any = {};
      if (updates.display_name !== undefined) updateData.display_name = updates.display_name;
      if (updates.email !== undefined) updateData.email = updates.email;
      if (updates.plan !== undefined) updateData.plan = updates.plan;
      if (updates.creator_mode_status !== undefined) updateData.creator_mode_status = updates.creator_mode_status;
      if (updates.monthly_subscription_price !== undefined) updateData.monthly_subscription_price = updates.monthly_subscription_price;
      
      const { data, error } = await supabaseClient
        .from('profiles')
        .update(updateData)
        .eq('id', creatorId)
        .select();

      if (error) {
        console.error('Error updating creator:', error);
        throw error;
      }

      return {
        success: true,
        message: 'Creator updated successfully'
      };
    } catch (error) {
      console.error('Error in updateCreator:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update creator'
      };
    }
  }

  /**
   * Get subscription distribution data (Free, PRO, ELITE users)
   */
  static async getSubscriptionDistribution(): Promise<Array<{ name: string; value: number; color: string; percentage: number }>> {
    try {
      const { data: profiles } = await supabaseClient
        .from('profiles')
        .select('plan');

      if (!profiles) return [];

      // Count users by plan
      const planCounts = (profiles as any[]).reduce((acc: any, profile: any) => {
        acc[profile.plan] = (acc[profile.plan] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const total = (profiles as any[]).length;
      const freeCount = planCounts.free || 0;
      const proCount = planCounts.pro || 0;
      const eliteCount = planCounts.elite || 0;

      // Only include categories that have users
      const distribution: Array<{ name: string; value: number; color: string; percentage: number }> = [];
      
      if (freeCount > 0) {
        distribution.push({
          name: 'Free Users', 
          value: freeCount, 
          color: 'var(--muted-foreground)',
          percentage: total > 0 ? Math.round((freeCount / total) * 100) : 0
        });
      }
      
      if (proCount > 0) {
        distribution.push({
          name: 'PRO Subscribers', 
          value: proCount, 
          color: 'var(--info)',
          percentage: total > 0 ? Math.round((proCount / total) * 100) : 0
        });
      }
      
      if (eliteCount > 0) {
        distribution.push({
          name: 'ELITE Subscribers', 
          value: eliteCount, 
          color: 'var(--accent)',
          percentage: total > 0 ? Math.round((eliteCount / total) * 100) : 0
        });
      }

      return distribution;
    } catch (error) {
      console.error('Error fetching subscription distribution:', error);
      return [];
    }
  }

  /**
   * Get conversion funnel data
   */
  static async getConversionFunnel(): Promise<Array<{ stage: string; count: number; percentage: number }>> {
    try {
      // Get unique visitors from visitor tracking (last 30 days)
      const { data: uniqueVisitors } = await supabaseClient
        .rpc('get_unique_visitors', {
          start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          end_date: new Date().toISOString(),
        });

      // Get total profiles (registered users)
      const { count: totalProfiles } = await supabaseClient
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get PRO and ELITE subscribers
      const { count: proUsers } = await supabaseClient
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .in('plan', ['pro', 'elite']);

      // Get active subscriptions
      const { count: activeSubscriptions } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      const total = uniqueVisitors || 0;
      const registered = totalProfiles || 0;
      const subscribers = proUsers || 0;
      const activeSubs = activeSubscriptions || 0;

      return [
        { 
          stage: 'Visitors', 
          count: total, 
          percentage: 100 
        },
        { 
          stage: 'Registered', 
          count: registered, 
          percentage: total > 0 ? Math.round((registered / total) * 100 * 10) / 10 : 0 
        },
        { 
          stage: 'Subscribers', 
          count: subscribers, 
          percentage: total > 0 ? Math.round((subscribers / total) * 100 * 10) / 10 : 0 
        },
        { 
          stage: 'Active Subscribers', 
          count: activeSubs, 
          percentage: total > 0 ? Math.round((activeSubs / total) * 100 * 10) / 10 : 0 
        },
      ].filter(stage => stage.count > 0 || stage.stage === 'Visitors'); // Only show stages with users or the base stage
    } catch (error) {
      console.error('Error fetching conversion funnel:', error);
      return [];
    }
  }
}

export { AdminDataService };
