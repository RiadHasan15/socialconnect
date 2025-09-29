import supabase from '../utils/supabase/client';

/**
 * Premium Analytics Service
 * Handles data collection and reporting for premium posts
 */

export interface PremiumPostAnalytics {
  postId: string;
  totalViews: number;
  uniqueViewers: number;
  totalPurchases: number;
  uniquePurchasers: number;
  totalRevenue: number;
  conversionRate: number;
  averagePurchaseTime: number; // in seconds
  topCountries: Array<{ country: string; count: number }>;
  topDevices: Array<{ device: string; count: number }>;
  hourlyDistribution: Array<{ hour: number; count: number }>;
  dailyDistribution: Array<{ date: string; count: number }>;
}

export interface CreatorAnalytics {
  creatorId: string;
  totalPosts: number;
  premiumPosts: number;
  totalRevenue: number;
  totalSubscribers: number;
  averagePostPerformance: number;
  topPerformingPosts: Array<{ postId: string; revenue: number; views: number }>;
  revenueByMonth: Array<{ month: string; revenue: number }>;
  subscriberGrowth: Array<{ date: string; count: number }>;
}

export interface PlatformAnalytics {
  totalPremiumPosts: number;
  totalRevenue: number;
  totalCreators: number;
  averagePostPrice: number;
  topCategories: Array<{ category: string; count: number }>;
  revenueByMonth: Array<{ month: string; revenue: number }>;
  creatorEarnings: Array<{ creatorId: string; earnings: number }>;
}

export interface AnalyticsFilters {
  startDate?: string;
  endDate?: string;
  postId?: string;
  creatorId?: string;
  category?: string;
  device?: string;
  country?: string;
}

class PremiumAnalyticsService {
  /**
   * Get analytics for a specific premium post
   */
  static async getPostAnalytics(
    postId: string,
    filters?: AnalyticsFilters
  ): Promise<PremiumPostAnalytics> {
    try {
      // Get basic post metrics
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('id, user_id, is_premium, pay_per_post_price, created_at')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        throw new Error('Post not found');
      }

      // Get view tracking data
      const { data: views, error: viewsError } = await supabase
        .from('post_views')
        .select('user_id, created_at, device_type, country')
        .eq('post_id', postId);

      if (viewsError) {
        console.error('Error fetching views:', viewsError);
      }

      // Get purchase data
      const { data: purchases, error: purchasesError } = await supabase
        .from('post_purchases')
        .select('user_id, created_at, amount_paid, currency')
        .eq('post_id', postId);

      if (purchasesError) {
        console.error('Error fetching purchases:', purchasesError);
      }

      // Calculate metrics
      const totalViews = views?.length || 0;
      const uniqueViewers = new Set(views?.map(v => v.user_id) || []).size;
      const totalPurchases = purchases?.length || 0;
      const uniquePurchasers = new Set(purchases?.map(p => p.user_id) || []).size;
      
      const totalRevenue = purchases?.reduce((total, purchase) => {
        const amountInGBP = purchase.currency === 'COINS' 
          ? purchase.amount_paid * 0.0095 
          : purchase.amount_paid;
        return total + amountInGBP;
      }, 0) || 0;

      const conversionRate = totalViews > 0 ? (totalPurchases / totalViews) * 100 : 0;

      // Calculate average purchase time (time from view to purchase)
      let averagePurchaseTime = 0;
      if (purchases && views) {
        const purchaseTimes: number[] = [];
        
        for (const purchase of purchases) {
          const userViews = views.filter(v => v.user_id === purchase.user_id);
          if (userViews.length > 0) {
            const firstView = userViews.reduce((earliest, view) => 
              new Date(view.created_at) < new Date(earliest.created_at) ? view : earliest
            );
            const timeDiff = new Date(purchase.created_at).getTime() - new Date(firstView.created_at).getTime();
            purchaseTimes.push(timeDiff / 1000); // Convert to seconds
          }
        }
        
        averagePurchaseTime = purchaseTimes.length > 0 
          ? purchaseTimes.reduce((sum, time) => sum + time, 0) / purchaseTimes.length 
          : 0;
      }

      // Get top countries
      const countryCounts = views?.reduce((acc, view) => {
        const country = view.country || 'Unknown';
        acc[country] = (acc[country] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const topCountries = Object.entries(countryCounts)
        .map(([country, count]) => ({ country, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Get top devices
      const deviceCounts = views?.reduce((acc, view) => {
        const device = view.device_type || 'Unknown';
        acc[device] = (acc[device] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const topDevices = Object.entries(deviceCounts)
        .map(([device, count]) => ({ device, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Get hourly distribution
      const hourlyCounts = new Array(24).fill(0);
      views?.forEach(view => {
        const hour = new Date(view.created_at).getHours();
        hourlyCounts[hour]++;
      });

      const hourlyDistribution = hourlyCounts.map((count, hour) => ({ hour, count }));

      // Get daily distribution (last 30 days)
      const dailyDistribution: Array<{ date: string; count: number }> = [];
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 30);

      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        const dayViews = views?.filter(view => 
          view.created_at.startsWith(dateStr)
        ).length || 0;
        
        dailyDistribution.push({ date: dateStr, count: dayViews });
      }

      return {
        postId,
        totalViews,
        uniqueViewers,
        totalPurchases,
        uniquePurchasers,
        totalRevenue,
        conversionRate,
        averagePurchaseTime,
        topCountries,
        topDevices,
        hourlyDistribution,
        dailyDistribution
      };
    } catch (error) {
      console.error('Error in getPostAnalytics:', error);
      throw error;
    }
  }

  /**
   * Get analytics for a creator
   */
  static async getCreatorAnalytics(
    creatorId: string,
    filters?: AnalyticsFilters
  ): Promise<CreatorAnalytics> {
    try {
      // Get creator's posts
      let postsQuery = supabase
        .from('posts')
        .select('id, is_premium, pay_per_post_price, created_at')
        .eq('user_id', creatorId);

      if (filters?.startDate) {
        postsQuery = postsQuery.gte('created_at', filters.startDate);
      }
      
      if (filters?.endDate) {
        postsQuery = postsQuery.lte('created_at', filters.endDate);
      }

      const { data: posts, error: postsError } = await postsQuery;

      if (postsError) {
        console.error('Error fetching creator posts:', postsError);
        throw new Error('Failed to fetch creator posts');
      }

      const totalPosts = posts?.length || 0;
      const premiumPosts = posts?.filter(p => p.is_premium).length || 0;

      // Calculate total revenue
      let totalRevenue = 0;
      const topPerformingPosts: Array<{ postId: string; revenue: number; views: number }> = [];

      for (const post of posts || []) {
        if (post.is_premium) {
          const postAnalytics = await this.getPostAnalytics(post.id, filters);
          totalRevenue += postAnalytics.totalRevenue;
          
          topPerformingPosts.push({
            postId: post.id,
            revenue: postAnalytics.totalRevenue,
            views: postAnalytics.totalViews
          });
        }
      }

      // Sort top performing posts
      topPerformingPosts.sort((a, b) => b.revenue - a.revenue);

      // Get subscriber count
      const { data: subscribers, error: subscribersError } = await supabase
        .from('subscriptions')
        .select('id')
        .eq('creator_id', creatorId)
        .eq('status', 'active');

      if (subscribersError) {
        console.error('Error fetching subscribers:', subscribersError);
      }

      const totalSubscribers = subscribers?.length || 0;

      // Calculate average post performance
      const averagePostPerformance = totalPosts > 0 ? totalRevenue / totalPosts : 0;

      // Get revenue by month (last 12 months)
      const revenueByMonth: Array<{ month: string; revenue: number }> = [];
      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(endDate.getMonth() - 12);

      for (let d = new Date(startDate); d <= endDate; d.setMonth(d.getMonth() + 1)) {
        const monthStr = d.toISOString().substring(0, 7); // YYYY-MM format
        
        const monthPosts = posts?.filter(post => 
          post.created_at.startsWith(monthStr)
        ) || [];

        let monthRevenue = 0;
        for (const post of monthPosts) {
          if (post.is_premium) {
            const postAnalytics = await this.getPostAnalytics(post.id, {
              ...filters,
              startDate: `${monthStr}-01`,
              endDate: `${monthStr}-31`
            });
            monthRevenue += postAnalytics.totalRevenue;
          }
        }
        
        revenueByMonth.push({ month: monthStr, revenue: monthRevenue });
      }

      // Get subscriber growth (last 30 days)
      const subscriberGrowth: Array<{ date: string; count: number }> = [];
      const growthEndDate = new Date();
      const growthStartDate = new Date();
      growthStartDate.setDate(growthEndDate.getDate() - 30);

      for (let d = new Date(growthStartDate); d <= growthEndDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        
        const { data: daySubscribers } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('creator_id', creatorId)
          .lte('created_at', `${dateStr}T23:59:59`)
          .eq('status', 'active');
        
        subscriberGrowth.push({ date: dateStr, count: daySubscribers?.length || 0 });
      }

      return {
        creatorId,
        totalPosts,
        premiumPosts,
        totalRevenue,
        totalSubscribers,
        averagePostPerformance,
        topPerformingPosts: topPerformingPosts.slice(0, 10),
        revenueByMonth,
        subscriberGrowth
      };
    } catch (error) {
      console.error('Error in getCreatorAnalytics:', error);
      throw error;
    }
  }

  /**
   * Get platform-wide analytics
   */
  static async getPlatformAnalytics(
    filters?: AnalyticsFilters
  ): Promise<PlatformAnalytics> {
    try {
      // Get all premium posts
      let postsQuery = supabase
        .from('posts')
        .select('id, user_id, is_premium, pay_per_post_price, created_at')
        .eq('is_premium', true);

      if (filters?.startDate) {
        postsQuery = postsQuery.gte('created_at', filters.startDate);
      }
      
      if (filters?.endDate) {
        postsQuery = postsQuery.lte('created_at', filters.endDate);
      }

      const { data: posts, error: postsError } = await postsQuery;

      if (postsError) {
        console.error('Error fetching platform posts:', postsError);
        throw new Error('Failed to fetch platform posts');
      }

      const totalPremiumPosts = posts?.length || 0;

      // Calculate total revenue
      let totalRevenue = 0;
      const creatorEarnings: Record<string, number> = {};

      for (const post of posts || []) {
        const postAnalytics = await this.getPostAnalytics(post.id, filters);
        totalRevenue += postAnalytics.totalRevenue;
        
        creatorEarnings[post.user_id] = (creatorEarnings[post.user_id] || 0) + postAnalytics.totalRevenue;
      }

      // Get unique creators
      const uniqueCreators = new Set(posts?.map(p => p.user_id) || []).size;

      // Calculate average post price
      const totalPrice = posts?.reduce((sum, post) => sum + (post.pay_per_post_price || 0), 0) || 0;
      const averagePostPrice = totalPremiumPosts > 0 ? totalPrice / totalPremiumPosts : 0;

      // Get revenue by month (last 12 months)
      const revenueByMonth: Array<{ month: string; revenue: number }> = [];
      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(endDate.getMonth() - 12);

      for (let d = new Date(startDate); d <= endDate; d.setMonth(d.getMonth() + 1)) {
        const monthStr = d.toISOString().substring(0, 7);
        
        const monthPosts = posts?.filter(post => 
          post.created_at.startsWith(monthStr)
        ) || [];

        let monthRevenue = 0;
        for (const post of monthPosts) {
          const postAnalytics = await this.getPostAnalytics(post.id, {
            ...filters,
            startDate: `${monthStr}-01`,
            endDate: `${monthStr}-31`
          });
          monthRevenue += postAnalytics.totalRevenue;
        }
        
        revenueByMonth.push({ month: monthStr, revenue: monthRevenue });
      }

      // Convert creator earnings to array and sort
      const creatorEarningsArray = Object.entries(creatorEarnings)
        .map(([creatorId, earnings]) => ({ creatorId, earnings }))
        .sort((a, b) => b.earnings - a.earnings)
        .slice(0, 20);

      return {
        totalPremiumPosts,
        totalRevenue,
        totalCreators: uniqueCreators,
        averagePostPrice,
        topCategories: [], // TODO: Implement category tracking
        revenueByMonth,
        creatorEarnings: creatorEarningsArray
      };
    } catch (error) {
      console.error('Error in getPlatformAnalytics:', error);
      throw error;
    }
  }

  /**
   * Track premium post view
   */
  static async trackPremiumPostView(
    postId: string,
    userId: string,
    metadata?: {
      deviceType?: string;
      country?: string;
      referrer?: string;
    }
  ): Promise<void> {
    try {
      await supabase
        .from('post_views')
        .insert({
          post_id: postId,
          user_id: userId,
          device_type: metadata?.deviceType,
          country: metadata?.country,
          referrer: metadata?.referrer,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Error tracking premium post view:', error);
      // Don't throw error as this is just for analytics
    }
  }

  /**
   * Track premium post purchase
   */
  static async trackPremiumPostPurchase(
    postId: string,
    userId: string,
    amount: number,
    currency: string,
    metadata?: {
      deviceType?: string;
      country?: string;
      referrer?: string;
    }
  ): Promise<void> {
    try {
      // Track in post_purchases table (already handled by purchase service)
      // Additional analytics tracking
      await supabase
        .from('premium_post_audit_log')
        .insert({
          user_id: userId,
          post_id: postId,
          action: 'purchase',
          details: {
            amount,
            currency,
            device_type: metadata?.deviceType,
            country: metadata?.country,
            referrer: metadata?.referrer
          }
        });
    } catch (error) {
      console.error('Error tracking premium post purchase:', error);
      // Don't throw error as this is just for analytics
    }
  }

  /**
   * Get real-time analytics dashboard data
   */
  static async getRealTimeAnalytics(
    creatorId?: string
  ): Promise<{
    activeUsers: number;
    recentPurchases: number;
    todayRevenue: number;
    trendingPosts: Array<{ postId: string; views: number; purchases: number }>;
  }> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Get active users (users who viewed posts in last hour)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      
      let activeUsersQuery = supabase
        .from('post_views')
        .select('user_id')
        .gte('created_at', oneHourAgo);
      
      if (creatorId) {
        const { data: creatorPosts } = await supabase
          .from('posts')
          .select('id')
          .eq('user_id', creatorId);
        
        const postIds = creatorPosts?.map(p => p.id) || [];
        if (postIds.length > 0) {
          activeUsersQuery = activeUsersQuery.in('post_id', postIds);
        }
      }
      
      const { data: recentViews } = await activeUsersQuery;
      const activeUsers = new Set(recentViews?.map(v => v.user_id) || []).size;

      // Get recent purchases (last 24 hours)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      
      let recentPurchasesQuery = supabase
        .from('post_purchases')
        .select('id, amount_paid, currency')
        .gte('created_at', oneDayAgo);
      
      if (creatorId) {
        const { data: creatorPosts } = await supabase
          .from('posts')
          .select('id')
          .eq('user_id', creatorId);
        
        const postIds = creatorPosts?.map(p => p.id) || [];
        if (postIds.length > 0) {
          recentPurchasesQuery = recentPurchasesQuery.in('post_id', postIds);
        }
      }
      
      const { data: recentPurchases } = await recentPurchasesQuery;
      const recentPurchasesCount = recentPurchases?.length || 0;

      // Calculate today's revenue
      const todayRevenue = recentPurchases?.reduce((total, purchase) => {
        const amountInGBP = purchase.currency === 'COINS' 
          ? purchase.amount_paid * 0.0095 
          : purchase.amount_paid;
        return total + amountInGBP;
      }, 0) || 0;

      // Get trending posts (posts with most views in last 24 hours)
      let trendingPostsQuery = supabase
        .from('post_views')
        .select('post_id')
        .gte('created_at', oneDayAgo);
      
      if (creatorId) {
        const { data: creatorPosts } = await supabase
          .from('posts')
          .select('id')
          .eq('user_id', creatorId);
        
        const postIds = creatorPosts?.map(p => p.id) || [];
        if (postIds.length > 0) {
          trendingPostsQuery = trendingPostsQuery.in('post_id', postIds);
        }
      }
      
      const { data: trendingViews } = await trendingPostsQuery;
      
      const postViewCounts = trendingViews?.reduce((acc, view) => {
        acc[view.post_id] = (acc[view.post_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const trendingPosts = Object.entries(postViewCounts)
        .map(([postId, views]) => ({ postId, views, purchases: 0 })) // TODO: Add purchase count
        .sort((a, b) => b.views - a.views)
        .slice(0, 10);

      return {
        activeUsers,
        recentPurchases: recentPurchasesCount,
        todayRevenue,
        trendingPosts
      };
    } catch (error) {
      console.error('Error in getRealTimeAnalytics:', error);
      return {
        activeUsers: 0,
        recentPurchases: 0,
        todayRevenue: 0,
        trendingPosts: []
      };
    }
  }
}

export default PremiumAnalyticsService;
