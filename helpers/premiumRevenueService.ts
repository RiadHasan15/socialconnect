import supabase from '../utils/supabase/client';

/**
 * Premium Revenue Service
 * Handles revenue calculation and creator payouts for premium posts
 */

export interface RevenueCalculation {
  totalRevenue: number;
  platformFee: number;
  creatorPayout: number;
  currency: string;
  breakdown: {
    postPurchases: number;
    subscriptionAccess: number;
    tips: number;
  };
}

export interface CreatorPayout {
  creatorId: string;
  totalEarnings: number;
  platformFee: number;
  netPayout: number;
  currency: string;
  period: {
    startDate: string;
    endDate: string;
  };
  transactions: Array<{
    type: 'premium_post' | 'subscription' | 'tip';
    amount: number;
    postId?: string;
    transactionId: string;
    createdAt: string;
  }>;
}

export interface PayoutRequest {
  creatorId: string;
  amount: number;
  currency: string;
  paymentMethod: 'bank_transfer' | 'paypal' | 'stripe';
  paymentDetails: any;
}

class PremiumRevenueService {
  private static readonly PLATFORM_FEE_PERCENTAGE = 10; // 10% platform fee
  private static readonly MINIMUM_PAYOUT_AMOUNT = 10; // £10 minimum payout

  /**
   * Calculate revenue for a specific post
   */
  static async calculatePostRevenue(
    postId: string,
    startDate?: string,
    endDate?: string
  ): Promise<RevenueCalculation> {
    try {
      // Get post details
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('id, user_id, pay_per_post_price, is_premium, tips_amount')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        throw new Error('Post not found');
      }

      if (!post.is_premium) {
        return {
          totalRevenue: 0,
          platformFee: 0,
          creatorPayout: 0,
          currency: 'GBP',
          breakdown: {
            postPurchases: 0,
            subscriptionAccess: 0,
            tips: 0
          }
        };
      }

      // Get post purchases
      let purchaseQuery = supabase
        .from('post_purchases')
        .select('amount_paid, currency, created_at')
        .eq('post_id', postId);

      if (startDate) {
        purchaseQuery = purchaseQuery.gte('created_at', startDate);
      }
      
      if (endDate) {
        purchaseQuery = purchaseQuery.lte('created_at', endDate);
      }

      const { data: purchases, error: purchaseError } = await purchaseQuery;

      if (purchaseError) {
        console.error('Error fetching purchases:', purchaseError);
        throw new Error('Failed to fetch purchase data');
      }

      // Calculate revenue from purchases
      const postPurchases = purchases?.reduce((total, purchase) => {
        // Convert coins to GBP (assuming 1 coin = £0.0095)
        const amountInGBP = purchase.currency === 'COINS' 
          ? purchase.amount_paid * 0.0095 
          : purchase.amount_paid;
        return total + amountInGBP;
      }, 0) || 0;

      // Get subscription access revenue (if applicable)
      const subscriptionAccess = 0; // TODO: Implement subscription revenue calculation

      // Get tips revenue
      const tips = post.tips_amount || 0;

      const totalRevenue = postPurchases + subscriptionAccess + tips;
      const platformFee = totalRevenue * (this.PLATFORM_FEE_PERCENTAGE / 100);
      const creatorPayout = totalRevenue - platformFee;

      return {
        totalRevenue,
        platformFee,
        creatorPayout,
        currency: 'GBP',
        breakdown: {
          postPurchases,
          subscriptionAccess,
          tips
        }
      };
    } catch (error) {
      console.error('Error in calculatePostRevenue:', error);
      throw error;
    }
  }

  /**
   * Calculate total revenue for a creator
   */
  static async calculateCreatorRevenue(
    creatorId: string,
    startDate?: string,
    endDate?: string
  ): Promise<CreatorPayout> {
    try {
      // Get all premium posts by creator
      let postsQuery = supabase
        .from('posts')
        .select('id, pay_per_post_price, tips_amount')
        .eq('user_id', creatorId)
        .eq('is_premium', true);

      if (startDate) {
        postsQuery = postsQuery.gte('created_at', startDate);
      }
      
      if (endDate) {
        postsQuery = postsQuery.lte('created_at', endDate);
      }

      const { data: posts, error: postsError } = await postsQuery;

      if (postsError) {
        console.error('Error fetching creator posts:', postsError);
        throw new Error('Failed to fetch creator posts');
      }

      let totalEarnings = 0;
      const transactions: CreatorPayout['transactions'] = [];

      // Calculate revenue for each post
      for (const post of posts || []) {
        const postRevenue = await this.calculatePostRevenue(post.id, startDate, endDate);
        totalEarnings += postRevenue.creatorPayout;

        // Add transaction records
        if (postRevenue.breakdown.postPurchases > 0) {
          transactions.push({
            type: 'premium_post',
            amount: postRevenue.breakdown.postPurchases,
            postId: post.id,
            transactionId: `post_${post.id}`,
            createdAt: new Date().toISOString()
          });
        }

        if (postRevenue.breakdown.tips > 0) {
          transactions.push({
            type: 'tip',
            amount: postRevenue.breakdown.tips,
            postId: post.id,
            transactionId: `tip_${post.id}`,
            createdAt: new Date().toISOString()
          });
        }
      }

      const platformFee = totalEarnings * (this.PLATFORM_FEE_PERCENTAGE / 100);
      const netPayout = totalEarnings - platformFee;

      return {
        creatorId,
        totalEarnings,
        platformFee,
        netPayout,
        currency: 'GBP',
        period: {
          startDate: startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          endDate: endDate || new Date().toISOString()
        },
        transactions
      };
    } catch (error) {
      console.error('Error in calculateCreatorRevenue:', error);
      throw error;
    }
  }

  /**
   * Process creator payout
   */
  static async processCreatorPayout(
    payoutRequest: PayoutRequest
  ): Promise<{ success: boolean; message: string; payoutId?: string }> {
    try {
      // Validate minimum payout amount
      if (payoutRequest.amount < this.MINIMUM_PAYOUT_AMOUNT) {
        return {
          success: false,
          message: `Minimum payout amount is £${this.MINIMUM_PAYOUT_AMOUNT}`
        };
      }

      // Check creator's available balance
      const creatorRevenue = await this.calculateCreatorRevenue(payoutRequest.creatorId);
      
      if (creatorRevenue.netPayout < payoutRequest.amount) {
        return {
          success: false,
          message: 'Insufficient balance for payout'
        };
      }

      // Create payout record
      const { data: payout, error: payoutError } = await supabase
        .from('creator_payouts')
        .insert({
          creator_id: payoutRequest.creatorId,
          amount: payoutRequest.amount,
          currency: payoutRequest.currency,
          payment_method: payoutRequest.paymentMethod,
          payment_details: payoutRequest.paymentDetails,
          status: 'pending',
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (payoutError) {
        console.error('Error creating payout record:', payoutError);
        return {
          success: false,
          message: 'Failed to create payout record'
        };
      }

      // TODO: Integrate with actual payment processor (Stripe, PayPal, etc.)
      // For now, we'll just mark it as processed
      await supabase
        .from('creator_payouts')
        .update({ status: 'processed' })
        .eq('id', payout.id);

      return {
        success: true,
        message: 'Payout processed successfully',
        payoutId: payout.id
      };
    } catch (error) {
      console.error('Error in processCreatorPayout:', error);
      return {
        success: false,
        message: 'Error processing payout'
      };
    }
  }

  /**
   * Get revenue analytics for a creator
   */
  static async getCreatorRevenueAnalytics(
    creatorId: string,
    period: '7d' | '30d' | '90d' | '1y' = '30d'
  ): Promise<{
    totalRevenue: number;
    totalPayouts: number;
    pendingPayouts: number;
    topPosts: Array<{ postId: string; revenue: number }>;
    revenueByDay: Array<{ date: string; revenue: number }>;
    platformFee: number;
  }> {
    try {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (period) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(endDate.getFullYear() - 1);
          break;
      }

      const creatorRevenue = await this.calculateCreatorRevenue(
        creatorId,
        startDate.toISOString(),
        endDate.toISOString()
      );

      // Get payout history
      const { data: payouts, error: payoutsError } = await supabase
        .from('creator_payouts')
        .select('amount, status')
        .eq('creator_id', creatorId)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (payoutsError) {
        console.error('Error fetching payouts:', payoutsError);
      }

      const totalPayouts = payouts?.reduce((total, payout) => {
        return payout.status === 'processed' ? total + payout.amount : total;
      }, 0) || 0;

      const pendingPayouts = payouts?.reduce((total, payout) => {
        return payout.status === 'pending' ? total + payout.amount : total;
      }, 0) || 0;

      // Get top posts by revenue
      const topPosts = creatorRevenue.transactions
        .filter(t => t.type === 'premium_post')
        .reduce((acc, transaction) => {
          const existing = acc.find(p => p.postId === transaction.postId);
          if (existing) {
            existing.revenue += transaction.amount;
          } else {
            acc.push({
              postId: transaction.postId!,
              revenue: transaction.amount
            });
          }
          return acc;
        }, [] as Array<{ postId: string; revenue: number }>)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Generate revenue by day data
      const revenueByDay: Array<{ date: string; revenue: number }> = [];
      const currentDate = new Date(startDate);
      
      while (currentDate <= endDate) {
        const dayStart = new Date(currentDate);
        const dayEnd = new Date(currentDate);
        dayEnd.setDate(dayEnd.getDate() + 1);
        
        const dayRevenue = await this.calculateCreatorRevenue(
          creatorId,
          dayStart.toISOString(),
          dayEnd.toISOString()
        );
        
        revenueByDay.push({
          date: currentDate.toISOString().split('T')[0],
          revenue: dayRevenue.totalEarnings
        });
        
        currentDate.setDate(currentDate.getDate() + 1);
      }

      return {
        totalRevenue: creatorRevenue.totalEarnings,
        totalPayouts,
        pendingPayouts,
        topPosts,
        revenueByDay,
        platformFee: creatorRevenue.platformFee
      };
    } catch (error) {
      console.error('Error in getCreatorRevenueAnalytics:', error);
      throw error;
    }
  }

  /**
   * Get platform-wide revenue statistics
   */
  static async getPlatformRevenueStats(
    startDate?: string,
    endDate?: string
  ): Promise<{
    totalRevenue: number;
    totalPlatformFee: number;
    totalCreatorPayouts: number;
    activeCreators: number;
    topCreators: Array<{ creatorId: string; revenue: number }>;
  }> {
    try {
      // Get all creators with premium posts
      const { data: premiumPosts } = await supabase
        .from('posts')
        .select('user_id')
        .eq('is_premium', true);
      
      const creatorIds = [...new Set(premiumPosts?.map(p => p.user_id) || [])];
      
      let creatorsQuery = supabase
        .from('profiles')
        .select('id');
      
      if (creatorIds.length > 0) {
        creatorsQuery = creatorsQuery.in('id', creatorIds);
      }

      if (startDate) {
        creatorsQuery = creatorsQuery.gte('created_at', startDate);
      }
      
      if (endDate) {
        creatorsQuery = creatorsQuery.lte('created_at', endDate);
      }

      const { data: creators, error: creatorsError } = await creatorsQuery;

      if (creatorsError) {
        console.error('Error fetching creators:', creatorsError);
        throw new Error('Failed to fetch creators');
      }

      let totalRevenue = 0;
      let totalPlatformFee = 0;
      let totalCreatorPayouts = 0;
      const creatorRevenues: Array<{ creatorId: string; revenue: number }> = [];

      // Calculate revenue for each creator
      for (const creator of creators || []) {
        const creatorRevenue = await this.calculateCreatorRevenue(
          creator.id,
          startDate,
          endDate
        );
        
        totalRevenue += creatorRevenue.totalEarnings;
        totalPlatformFee += creatorRevenue.platformFee;
        totalCreatorPayouts += creatorRevenue.netPayout;
        
        if (creatorRevenue.totalEarnings > 0) {
          creatorRevenues.push({
            creatorId: creator.id,
            revenue: creatorRevenue.totalEarnings
          });
        }
      }

      const topCreators = creatorRevenues
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      return {
        totalRevenue,
        totalPlatformFee,
        totalCreatorPayouts,
        activeCreators: creatorRevenues.length,
        topCreators
      };
    } catch (error) {
      console.error('Error in getPlatformRevenueStats:', error);
      throw error;
    }
  }
}

export default PremiumRevenueService;
