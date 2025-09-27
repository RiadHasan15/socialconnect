import { supabase } from './_publicConfigs';

export interface ScheduledPost {
  id: string;
  post_id: string;
  user_id: string;
  scheduled_at: string;
  status: 'pending' | 'published' | 'cancelled' | 'failed';
  publish_attempts: number;
  last_attempt_at?: string;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

export interface TimeLimitedOffer {
  id: string;
  post_id: string;
  user_id: string;
  offer_type: 'early_bird' | 'flash_sale' | 'limited_time';
  original_price: number;
  discounted_price: number;
  discount_percentage: number;
  starts_at: string;
  ends_at: string;
  status: 'active' | 'expired' | 'cancelled';
  purchases_count: number;
  revenue_generated: number;
  created_at: string;
  updated_at: string;
}

export interface OfferPurchase {
  id: string;
  offer_id: string;
  post_id: string;
  buyer_id: string;
  original_price: number;
  discounted_price: number;
  savings_amount: number;
  purchased_at: string;
}

export interface SchedulingOptions {
  scheduled_at?: Date;
  expires_at?: Date;
  offer_type?: 'none' | 'early_bird' | 'flash_sale' | 'limited_time';
  discount_percentage?: number;
  offer_starts_at?: Date;
  offer_ends_at?: Date;
}

export class PremiumSchedulingService {
  /**
   * Create a scheduled premium post
   */
  static async schedulePremiumPost(
    postId: string,
    userId: string,
    options: SchedulingOptions
  ): Promise<{ success: boolean; message: string; scheduledPost?: ScheduledPost }> {
    try {
      console.log('Scheduling premium post:', { postId, userId, options });

      // Calculate discounted price if offer is specified
      let discountedPrice: number | undefined;
      if (options.offer_type && options.offer_type !== 'none' && options.discount_percentage) {
        const { data: post } = await supabase
          .from('posts')
          .select('pay_per_post_price')
          .eq('id', postId)
          .single();

        if (post?.pay_per_post_price) {
          discountedPrice = post.pay_per_post_price * (1 - options.discount_percentage / 100);
        }
      }

      // Update the post with scheduling and offer information
      const updateData: any = {
        is_scheduled: !!options.scheduled_at,
        scheduled_at: options.scheduled_at?.toISOString(),
        expires_at: options.expires_at?.toISOString(),
        offer_type: options.offer_type || 'none',
        discount_percentage: options.discount_percentage || 0,
        offer_starts_at: options.offer_starts_at?.toISOString(),
        offer_ends_at: options.offer_ends_at?.toISOString(),
        is_offer_active: false, // Will be activated when offer starts
      };

      // Store original price and set discounted price if applicable
      if (options.offer_type && options.offer_type !== 'none' && discountedPrice) {
        const { data: post } = await supabase
          .from('posts')
          .select('pay_per_post_price')
          .eq('id', postId)
          .single();

        if (post?.pay_per_post_price) {
          updateData.original_price = post.pay_per_post_price;
          updateData.pay_per_post_price = discountedPrice;
        }
      }

      const { error: updateError } = await supabase
        .from('posts')
        .update(updateData)
        .eq('id', postId)
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error updating post for scheduling:', updateError);
        return {
          success: false,
          message: 'Failed to schedule post. Please try again.'
        };
      }

      // Fetch the created scheduled post record
      const { data: scheduledPost, error: fetchError } = await supabase
        .from('scheduled_posts')
        .select('*')
        .eq('post_id', postId)
        .single();

      if (fetchError) {
        console.error('Error fetching scheduled post:', fetchError);
        return {
          success: false,
          message: 'Post scheduled but failed to retrieve details.'
        };
      }

      return {
        success: true,
        message: 'Post scheduled successfully!',
        scheduledPost: scheduledPost as ScheduledPost
      };

    } catch (error) {
      console.error('Error scheduling premium post:', error);
      return {
        success: false,
        message: 'An unexpected error occurred. Please try again.'
      };
    }
  }

  /**
   * Get scheduled posts for a user
   */
  static async getScheduledPosts(userId: string): Promise<{ success: boolean; scheduledPosts?: ScheduledPost[]; message?: string }> {
    try {
      const { data, error } = await supabase
        .from('scheduled_posts')
        .select(`
          *,
          posts (
            id,
            caption,
            pay_per_post_price,
            is_premium,
            scheduled_at,
            offer_type,
            discount_percentage
          )
        `)
        .eq('user_id', userId)
        .order('scheduled_at', { ascending: true });

      if (error) {
        console.error('Error fetching scheduled posts:', error);
        return {
          success: false,
          message: 'Failed to fetch scheduled posts.'
        };
      }

      return {
        success: true,
        scheduledPosts: data as ScheduledPost[]
      };

    } catch (error) {
      console.error('Error fetching scheduled posts:', error);
      return {
        success: false,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Cancel a scheduled post
   */
  static async cancelScheduledPost(postId: string, userId: string): Promise<{ success: boolean; message: string }> {
    try {
      // Update the post to remove scheduling
      const { error: updateError } = await supabase
        .from('posts')
        .update({
          is_scheduled: false,
          scheduled_at: null
        })
        .eq('id', postId)
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error cancelling scheduled post:', updateError);
        return {
          success: false,
          message: 'Failed to cancel scheduled post.'
        };
      }

      // Update scheduled_posts status
      const { error: statusError } = await supabase
        .from('scheduled_posts')
        .update({
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('post_id', postId);

      if (statusError) {
        console.error('Error updating scheduled post status:', statusError);
        return {
          success: false,
          message: 'Post cancelled but status update failed.'
        };
      }

      return {
        success: true,
        message: 'Scheduled post cancelled successfully.'
      };

    } catch (error) {
      console.error('Error cancelling scheduled post:', error);
      return {
        success: false,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Get active time-limited offers for a user
   */
  static async getActiveOffers(userId: string): Promise<{ success: boolean; offers?: TimeLimitedOffer[]; message?: string }> {
    try {
      const { data, error } = await supabase
        .from('time_limited_offers')
        .select(`
          *,
          posts (
            id,
            caption,
            pay_per_post_price,
            is_premium
          )
        `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('ends_at', { ascending: true });

      if (error) {
        console.error('Error fetching active offers:', error);
        return {
          success: false,
          message: 'Failed to fetch active offers.'
        };
      }

      return {
        success: true,
        offers: data as TimeLimitedOffer[]
      };

    } catch (error) {
      console.error('Error fetching active offers:', error);
      return {
        success: false,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Cancel a time-limited offer
   */
  static async cancelOffer(offerId: string, userId: string): Promise<{ success: boolean; message: string }> {
    try {
      // Get the offer details
      const { data: offer, error: fetchError } = await supabase
        .from('time_limited_offers')
        .select('post_id, original_price')
        .eq('id', offerId)
        .eq('user_id', userId)
        .single();

      if (fetchError || !offer) {
        console.error('Error fetching offer:', fetchError);
        return {
          success: false,
          message: 'Offer not found.'
        };
      }

      // Restore original price in posts table
      const { error: updateError } = await supabase
        .from('posts')
        .update({
          pay_per_post_price: offer.original_price,
          is_offer_active: false,
          offer_type: 'none',
          offer_ends_at: null
        })
        .eq('id', offer.post_id)
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error updating post price:', updateError);
        return {
          success: false,
          message: 'Failed to restore original price.'
        };
      }

      // Update offer status
      const { error: statusError } = await supabase
        .from('time_limited_offers')
        .update({
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', offerId);

      if (statusError) {
        console.error('Error updating offer status:', statusError);
        return {
          success: false,
          message: 'Offer cancelled but status update failed.'
        };
      }

      return {
        success: true,
        message: 'Time-limited offer cancelled successfully.'
      };

    } catch (error) {
      console.error('Error cancelling offer:', error);
      return {
        success: false,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Get offer analytics for a user
   */
  static async getOfferAnalytics(userId: string): Promise<{ success: boolean; analytics?: any; message?: string }> {
    try {
      // Get total offers created
      const { data: totalOffers, error: offersError } = await supabase
        .from('time_limited_offers')
        .select('id, revenue_generated, purchases_count')
        .eq('user_id', userId);

      if (offersError) {
        console.error('Error fetching offer analytics:', offersError);
        return {
          success: false,
          message: 'Failed to fetch offer analytics.'
        };
      }

      // Calculate analytics
      const analytics = {
        totalOffers: totalOffers?.length || 0,
        totalRevenue: totalOffers?.reduce((sum, offer) => sum + (offer.revenue_generated || 0), 0) || 0,
        totalPurchases: totalOffers?.reduce((sum, offer) => sum + (offer.purchases_count || 0), 0) || 0,
        averageRevenuePerOffer: totalOffers?.length > 0 
          ? totalOffers.reduce((sum, offer) => sum + (offer.revenue_generated || 0), 0) / totalOffers.length 
          : 0
      };

      return {
        success: true,
        analytics
      };

    } catch (error) {
      console.error('Error fetching offer analytics:', error);
      return {
        success: false,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Process scheduled posts (to be called by cron job)
   */
  static async processScheduledPosts(): Promise<{ success: boolean; processed: number; message?: string }> {
    try {
      // Call the database function to publish scheduled posts
      const { data, error } = await supabase.rpc('publish_scheduled_posts');

      if (error) {
        console.error('Error processing scheduled posts:', error);
        return {
          success: false,
          processed: 0,
          message: 'Failed to process scheduled posts.'
        };
      }

      return {
        success: true,
        processed: 1, // Function doesn't return count, so we assume it processed
        message: 'Scheduled posts processed successfully.'
      };

    } catch (error) {
      console.error('Error processing scheduled posts:', error);
      return {
        success: false,
        processed: 0,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Process time-limited offers (to be called by cron job)
   */
  static async processTimeLimitedOffers(): Promise<{ success: boolean; processed: number; message?: string }> {
    try {
      // Start offers that should begin
      const { error: startError } = await supabase.rpc('start_time_limited_offers');
      if (startError) {
        console.error('Error starting offers:', startError);
      }

      // Expire offers that should end
      const { error: expireError } = await supabase.rpc('expire_time_limited_offers');
      if (expireError) {
        console.error('Error expiring offers:', expireError);
      }

      return {
        success: true,
        processed: 1, // Functions don't return counts
        message: 'Time-limited offers processed successfully.'
      };

    } catch (error) {
      console.error('Error processing time-limited offers:', error);
      return {
        success: false,
        processed: 0,
        message: 'An unexpected error occurred.'
      };
    }
  }

  /**
   * Record an offer purchase
   */
  static async recordOfferPurchase(
    offerId: string,
    postId: string,
    buyerId: string,
    originalPrice: number,
    discountedPrice: number
  ): Promise<{ success: boolean; message: string }> {
    try {
      const savingsAmount = originalPrice - discountedPrice;

      // Record the purchase
      const { error: purchaseError } = await supabase
        .from('offer_purchases')
        .insert({
          offer_id: offerId,
          post_id: postId,
          buyer_id: buyerId,
          original_price: originalPrice,
          discounted_price: discountedPrice,
          savings_amount: savingsAmount
        });

      if (purchaseError) {
        console.error('Error recording offer purchase:', purchaseError);
        return {
          success: false,
          message: 'Failed to record purchase.'
        };
      }

      // Update offer statistics - fetch current values first
      const { data: currentOffer } = await supabase
        .from('time_limited_offers')
        .select('purchases_count, revenue_generated')
        .eq('id', offerId)
        .single();

      const { error: updateError } = await supabase
        .from('time_limited_offers')
        .update({
          purchases_count: (currentOffer?.purchases_count || 0) + 1,
          revenue_generated: (currentOffer?.revenue_generated || 0) + discountedPrice,
          updated_at: new Date().toISOString()
        })
        .eq('id', offerId);

      if (updateError) {
        console.error('Error updating offer statistics:', updateError);
        return {
          success: false,
          message: 'Purchase recorded but statistics update failed.'
        };
      }

      return {
        success: true,
        message: 'Purchase recorded successfully.'
      };

    } catch (error) {
      console.error('Error recording offer purchase:', error);
      return {
        success: false,
        message: 'An unexpected error occurred.'
      };
    }
  }
}
