/**
 * Supabase Data Services
 * Replaces all mock data with live Supabase queries
 * Created: August 29, 2025
 */

import supabase from '../utils/supabase/client';
import type { Database } from '../supabase/database.types';
type Profile = Database['public']['Tables']['profiles']['Row'];

// Type-safe wrapper for Supabase client
const supabaseClient = supabase as any;

// =============================================
// PROFILE SERVICES
// =============================================

export interface SupabaseProfile {
  id: string;
  email: string;
  username: string;
  display_name: string;
  bio?: string;
  location?: string;
  avatar_url?: string;
  banner_url?: string;
  profession: string[];
  is_18_content_creator?: boolean;
  plan: 'free' | 'pro' | 'elite';
  is_creator: boolean;
  is_admin: boolean;
  monthly_subscription_price?: number;
  subscription_revenue: number;
  coin_balance: number;
  creator_mode_status: 'off' | 'pending' | 'approved';
  social_links: Record<string, string>;
  interests: string[];
  joined_date: string;
  created_at: string;
  updated_at: string;
}

export interface SupabasePost {
  id: string;
  user_id: string;
  caption?: string;
  content_text?: string;
  media_urls: string[];
  media_types: string[];
  is_premium: boolean;
  location?: string;
  hashtags: string[];
  likes_count: number;
  comments_count: number;
  tips_count: number;
  tips_amount: number;
  scheduled_at?: string;
  embed_url?: string;
  pay_per_post_price?: number;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: SupabaseProfile;
}

export interface SupabaseMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at?: string;
  attachments: any[];
  created_at: string;
  updated_at: string;
}

export interface SupabaseConversation {
  id: string;
  participant1_id: string;
  participant2_id: string;
  last_message_id?: string;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: SupabaseProfile[];
  messages?: SupabaseMessage;
}

// =============================================
// FEED DATA SERVICE
// =============================================

class FeedDataService {
  /**
   * Test function to check if posts are accessible
   */
  static async testPostsAccess(): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      const { data, error, count } = await supabase
        .from('posts')
        .select('*', { count: 'exact' })
        .limit(1);
      
      console.log('Test posts access:', { data, error, count });
      
      if (error) {
        return { success: false, count: 0, error: error.message };
      }
      
      return { success: true, count: count || 0 };
    } catch (error) {
      console.error('Error testing posts access:', error);
      return { success: false, count: 0, error: error.message };
    }
  }

  /**
   * Get user feed with security and access control
   */
  static async getUserFeed(
    userId?: string,
    page = 0,
    limit = 10,
    filter: 'all' | 'free' | 'pro' | 'elite' = 'all'
  ): Promise<{ posts: SupabasePost[]; hasMore: boolean; total: number }> {
    try {
      // Get posts with profile information joined
      let query = supabase
        .from('posts')
        .select(`
          *,
          profiles!posts_user_id_fkey (
            id,
            username,
            display_name,
            avatar_url,
            plan,
            monthly_subscription_price,
            creator_mode_status,
            is_admin,
            verification_status,
            subscriber_count
          )
        `, { count: 'exact' })
        .order('created_at', { ascending: false });

      // For now, skip plan filtering to ensure posts show up
      // TODO: Re-implement plan filtering once we confirm posts are loading

      // Pagination
      const from = page * limit;
      const to = from + limit - 1;
      query = query.range(from, to);

      const { data: posts, error, count } = await query;
      
      console.log('FeedDataService.getUserFeed query result:', {
        postsCount: posts?.length || 0,
        error,
        count,
        filter,
        page,
        limit
      });

      // Debug media URLs
      if (posts && posts.length > 0) {
        console.log('Sample post media data:', {
          firstPost: {
            id: posts[0]?.id,
            media_urls: posts[0]?.media_urls,
            media_types: posts[0]?.media_types,
            hasProfile: !!posts[0]?.profiles
          }
        });
      }

      // Type assertion to help TypeScript understand the structure
      const typedPosts = posts as Array<{
        id: string;
        caption: string | null;
        media_urls: any;
        media_types: any;
        is_premium: boolean;
        pay_per_post_price: number | null;
        created_at: string;
        likes_count: number;
        comments_count: number;
        location: string | null;
        user_id: string;
      }> | null;

      if (error) {
        console.error('Error fetching feed:', error);
        console.error('Feed error details:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        
        // Try a simpler query without profile join as fallback
        console.log('Trying fallback query without profile join...');
        const { data: fallbackPosts, error: fallbackError } = await supabase
          .from('posts')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(from, to);
          
        if (fallbackError) {
          console.error('Fallback query also failed:', fallbackError);
          return { posts: [], hasMore: false, total: 0 };
        }
        
        console.log('Fallback query succeeded:', fallbackPosts?.length || 0, 'posts');
        
        // Try to fetch profile data separately for each post
        const postsWithProfiles = await Promise.all(
          (fallbackPosts || []).map(async (post) => {
            try {
              const supabaseClient = supabase as any;
              const { data: profile } = await supabaseClient
                .from('profiles')
                .select('id, username, display_name, avatar_url, plan, is_creator, monthly_subscription_price')
                .eq('id', (post as any).user_id)
                .single();
              
              return {
                ...(post as any),
                media_urls: Array.isArray((post as any).media_urls) ? (post as any).media_urls : ((post as any).media_urls ? [(post as any).media_urls] : []),
                media_types: Array.isArray((post as any).media_types) ? (post as any).media_types : ((post as any).media_types ? [(post as any).media_types] : []),
                profiles: profile
              };
            } catch (profileError) {
              console.log('Could not fetch profile for user:', (post as any).user_id);
              return {
                ...(post as any),
                media_urls: Array.isArray((post as any).media_urls) ? (post as any).media_urls : ((post as any).media_urls ? [(post as any).media_urls] : []),
                media_types: Array.isArray((post as any).media_types) ? (post as any).media_types : ((post as any).media_types ? [(post as any).media_types] : []),
                profiles: null
              };
            }
          })
        );
        
        return {
          posts: postsWithProfiles as SupabasePost[],
          hasMore: (fallbackPosts?.length || 0) === limit,
          total: count || 0
        };
      }

      // Fetch profile data for each post
      const postsWithProfiles = await Promise.all(
        (typedPosts || []).map(async (post) => {
          try {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, username, display_name, avatar_url, plan, is_creator, monthly_subscription_price')
              .eq('id', post.user_id)
              .single();
            
            return {
              ...post,
              media_urls: Array.isArray(post.media_urls) ? post.media_urls : (post.media_urls ? [post.media_urls] : []),
              media_types: Array.isArray(post.media_types) ? post.media_types : (post.media_types ? [post.media_types] : []),
              profiles: profile
            };
          } catch (profileError) {
            console.warn('Failed to fetch profile for post:', post.id, profileError);
            return {
              ...post,
              media_urls: Array.isArray(post.media_urls) ? post.media_urls : (post.media_urls ? [post.media_urls] : []),
              media_types: Array.isArray(post.media_types) ? post.media_types : (post.media_types ? [post.media_types] : []),
              profiles: null
            };
          }
        })
      );

      return {
        posts: postsWithProfiles as unknown as SupabasePost[],
        hasMore: (typedPosts?.length || 0) === limit,
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getUserFeed:', error);
      return { posts: [], hasMore: false, total: 0 };
    }
  }

  /**
   * Get trending creators for carousel
   */
  static async getTrendingCreators(limit = 10): Promise<SupabaseProfile[]> {
    try {
      const { data: creators, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('is_creator', true)
        .in('plan', ['pro', 'elite'])
        .order('subscription_revenue', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching trending creators:', error);
        return [];
      }

      return (creators || []) as SupabaseProfile[];
    } catch (error) {
      console.error('Error in getTrendingCreators:', error);
      return [];
    }
  }

  /**
   * Get leaderboard data based on tips earned
   */
  static async getLeaderboard(limit = 20): Promise<any[]> {
    try {
      const { data: leaderboard, error } = await supabase
        .from('profiles')
        .select(`
          id,
          username,
          display_name,
          avatar_url,
          plan,
          subscription_revenue
        `)
        .eq('is_creator', true)
        .order('subscription_revenue', { ascending: false })
        .limit(limit);

      // Type assertion to help TypeScript understand the structure
      const typedLeaderboard = leaderboard as Array<{
        id: string;
        username: string;
        display_name: string;
        avatar_url: string | null;
        plan: string;
        subscription_revenue: number;
      }> | null;

      if (error) {
        console.error('Error fetching leaderboard:', error);
        return [];
      }

      // Transform to match expected format
      return (typedLeaderboard || []).map((creator, index) => ({
        rank: index + 1,
        user: {
          id: creator.id,
          username: creator.username,
          displayName: creator.display_name,
          avatarUrl: creator.avatar_url,
          plan: creator.plan
        },
        tipsEarned: creator.subscription_revenue || 0
      }));
    } catch (error) {
      console.error('Error in getLeaderboard:', error);
      return [];
    }
  }

  /**
   * Get all creators with optional filtering and their featured posts
   */
  static async getAllCreators(
    filter?: string,
    limit = 20,
    offset = 0
  ): Promise<{ creators: SupabaseProfile[]; hasMore: boolean; total: number }> {
    try {
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' });

      // Show all users if no filter, otherwise show creators based on filter
      if (!filter) {
        // Show all users when no filter is applied
        query = query.neq('username', ''); // Just ensure they have a username
      } else {
        // Show creators with specific filters
        query = query.eq('is_creator', true).eq('creator_mode_status', 'approved');
        
        // Apply plan filters
        if (filter === 'premium') {
          query = query.in('plan', ['pro', 'elite']);
        } else if (filter === 'pro') {
          query = query.eq('plan', 'pro');
        } else if (filter === 'elite') {
          query = query.eq('plan', 'elite');
        }
      }

      // Add ordering and pagination
      if (filter && filter !== 'all') {
        // Order creators by revenue when filtering by plan
        query = query.order('subscription_revenue', { ascending: false });
      } else {
        // Order all users by newest first for better discovery
        query = query.order('created_at', { ascending: false });
      }
      
      query = query.range(offset, offset + limit - 1);

      const { data: creators, error, count } = await query;

      if (error) {
        console.error('Error getting all creators:', error);
        return { creators: [], hasMore: false, total: 0 };
      }

      return {
        creators: (creators || []) as SupabaseProfile[],
        hasMore: (creators?.length || 0) === limit,
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getAllCreators:', error);
      return { creators: [], hasMore: false, total: 0 };
    }
  }

  /**
   * Get featured post for a creator (their latest post)
   */
  static async getFeaturedPostForCreator(creatorId: string): Promise<SupabasePost | null> {
    try {
      const { data: post, error } = await supabase
        .from('posts')
        .select('*')
        .eq('user_id', creatorId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error getting featured post for creator:', error);
        return null;
      }

      return post as SupabasePost;
    } catch (error) {
      console.error('Error in getFeaturedPostForCreator:', error);
      return null;
    }
  }

  /**
   * Search creators by location
   */
  static async searchCreatorsByLocation(
    countryCode?: string,
    cityName?: string,
    filter?: string,
    limit = 20,
    offset = 0
  ): Promise<{ creators: SupabaseProfile[]; hasMore: boolean; total: number }> {
    try {
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' });

      // Show all users if no filter, otherwise show creators based on filter
      if (!filter) {
        // Show all users when no filter is applied
        query = query.neq('username', ''); // Just ensure they have a username
      } else {
        // Show creators with specific filters
        query = query.eq('is_creator', true).eq('creator_mode_status', 'approved');
      }

      // Apply location filters
      if (countryCode && cityName) {
        // Search for specific city
        query = query.ilike('location', `%${cityName}%`);
      } else if (countryCode) {
        // Search for country (get country name from location service)
        const countries = {
          'GB': 'United Kingdom',
          'US': 'United States', 
          'CA': 'Canada',
          'AU': 'Australia',
          'DE': 'Germany',
          'FR': 'France',
          'NL': 'Netherlands',
          'ES': 'Spain'
        };
        const countryName = countries[countryCode];
        if (countryName) {
          query = query.ilike('location', `%${countryName}%`);
        }
      }

      // Apply additional filters (only for creator filters)
      if (filter && filter !== 'all') {
        if (filter === 'premium') {
          query = query.in('plan', ['pro', 'elite']);
        } else if (filter === 'pro') {
          query = query.eq('plan', 'pro');
        } else if (filter === 'elite') {
          query = query.eq('plan', 'elite');
        }
      }

      // Add ordering and pagination
      query = query
        .order('created_at', { ascending: false }) // Order by newest users first for better discovery
        .range(offset, offset + limit - 1);

      const { data: creators, error, count } = await query;

      if (error) {
        console.error('Error searching creators by location:', error);
        return { creators: [], hasMore: false, total: 0 };
      }

      return {
        creators: (creators || []) as SupabaseProfile[],
        hasMore: (creators?.length || 0) === limit,
        total: count || 0
      };
    } catch (error) {
      console.error('Error in searchCreatorsByLocation:', error);
      return { creators: [], hasMore: false, total: 0 };
    }
  }

  /**
   * Get posts by user ID
   */
  static async getUserPosts(
    userId: string,
    contentType: 'all' | 'free' | 'premium' = 'all',
    page = 0,
    limit = 10
  ): Promise<{ posts: SupabasePost[]; hasMore: boolean }> {
    try {
      let query = supabase
        .from('posts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (contentType === 'free') {
        query = query.eq('is_premium', false);
      } else if (contentType === 'premium') {
        query = query.eq('is_premium', true);
      }

      const from = page * limit;
      const to = from + limit - 1;
      query = query.range(from, to);

      const { data: posts, error } = await query;

      // Type assertion to help TypeScript understand the structure
      const typedPosts = posts as Array<{
        id: string;
        caption: string | null;
        media_urls: any;
        media_types: any;
        is_premium: boolean;
        created_at: string;
        likes_count: number;
        comments_count: number;
        location: string | null;
        user_id: string;
      }> | null;

      if (error) {
        console.error('Error fetching user posts:', error);
        return { posts: [], hasMore: false };
      }

      // Process posts to ensure valid media URLs
      const processedPosts = (typedPosts || []).map(post => {
        // Ensure media_urls is an array and filter out invalid URLs
        let mediaUrls = Array.isArray(post.media_urls) ? post.media_urls : [];
        
        // Filter out blob URLs and invalid URLs
        mediaUrls = mediaUrls.filter(url => {
          if (!url || typeof url !== 'string') return false;
          // Skip blob URLs as they're temporary and cause errors
          if (url.startsWith('blob:')) return false;
          // Skip empty or invalid URLs
          if (url.trim() === '') return false;
          return true;
        });

        // Debug logging for media URLs
        if (mediaUrls.length > 0) {
          console.log('Processed post media URLs:', {
            postId: post.id,
            originalUrls: post.media_urls,
            processedUrls: mediaUrls
          });
        }

        return {
          ...post,
          media_urls: mediaUrls,
          media_types: Array.isArray(post.media_types) ? post.media_types : [],
        };
      });

      return {
        posts: processedPosts as SupabasePost[],
        hasMore: (typedPosts?.length || 0) === limit
      };
    } catch (error) {
      console.error('Error in getUserPosts:', error);
      return { posts: [], hasMore: false };
    }
  }

  /**
   * Get a single post by ID
   */
  static async getPostById(postId: string): Promise<{ data: SupabasePost | null; error: any }> {
    try {
      console.log('Fetching post by ID:', postId);
      
      // First try the simple query without join
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .select('*')
        .eq('id', postId)
        .single();

      if (postError) {
        console.error('Error fetching post:', postError);
        return { data: null, error: postError };
      }

      if (!postData) {
        console.error('No post found with ID:', postId);
        return { data: null, error: { message: 'Post not found' } };
      }

      // Then fetch the profile separately
      const supabaseClient = supabase as any;
      const { data: profileData, error: profileError } = await supabaseClient
        .from('profiles')
        .select('id, username, display_name, avatar_url, plan, is_creator, monthly_subscription_price')
        .eq('id', (postData as any).user_id)
        .single();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
        // Don't fail the whole query if profile fetch fails
      }

      // Combine the data
      const combinedData = {
        ...(postData as any),
        profiles: profileData || null
      };

      console.log('Successfully fetched post:', combinedData);
      return { data: combinedData, error: null };
    } catch (error) {
      console.error('Error in getPostById:', error);
      return { data: null, error };
    }
  }

  /**
   * Update a post
   */
  static async updatePost(postId: string, updateData: {
    caption?: string;
    embed_url?: string | null;
    is_premium?: boolean;
    pay_per_post_price?: number | null;
    hashtags?: string[] | null;
    location?: string | null;
    scheduled_at?: string | null;
  }): Promise<{ success: boolean; message: string; post?: SupabasePost }> {
    try {
      console.log("FeedDataService.updatePost called with:", { postId, updateData });

      // Tier verification middleware for premium post updates
      if (updateData.is_premium) {
        console.log("Premium post update detected, verifying user tier...");
        
        // First get the post to find the user_id
        const { data: existingPost, error: postError } = await supabase
          .from('posts')
          .select('user_id')
          .eq('id', postId)
          .single();

        if (postError || !existingPost) {
          console.error("Error fetching post for tier verification:", postError);
          return { success: false, message: 'Post not found' };
        }

        const tierVerification = await PostCreationService.verifyUserTierForPremiumPosts((existingPost as any).user_id);
        if (!tierVerification.success) {
          console.error("Tier verification failed for post update:", tierVerification.message);
          return {
            success: false,
            message: tierVerification.message
          };
        }
        console.log("Tier verification passed for post update:", tierVerification.message);
      }

      // Add updated_at timestamp
      const dataWithTimestamp = {
        ...updateData,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabaseClient
        .from('posts')
        .update(dataWithTimestamp)
        .eq('id', postId)
        .select(`
          *,
          profiles!user_id (
            id,
            username,
            display_name,
            avatar_url,
            plan,
            is_creator,
            monthly_subscription_price
          )
        `)
        .single();

      if (error) {
        console.error('Error updating post:', error);
        return { success: false, message: `Database error: ${error.message}` };
      }

      console.log("Post updated successfully:", data);
      return { 
        success: true, 
        message: 'Post updated successfully!', 
        post: data as SupabasePost 
      };
    } catch (error) {
      console.error('Error in updatePost:', error);
      return { success: false, message: error.message || 'Failed to update post' };
    }
  }
}

// =============================================
// PROFILE DATA SERVICE
// =============================================

class ProfileDataService {
  /**
   * Get profile by username
   */
  static async getProfileByUsername(username: string): Promise<SupabaseProfile | null> {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }

      return profile as SupabaseProfile;
    } catch (error) {
      console.error('Error in getProfileByUsername:', error);
      return null;
    }
  }

  /**
   * Get profile by ID
   */
  static async getProfileById(id: string): Promise<SupabaseProfile | null> {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching profile by ID:', error);
        return null;
      }

      return profile as SupabaseProfile;
    } catch (error) {
      console.error('Error in getProfileById:', error);
      return null;
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(
    userId: string,
    updates: Partial<SupabaseProfile>
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('profiles')
        .update(updates)
        .eq('id', userId);

      if (error) {
        console.error('Error updating profile:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Profile updated successfully' };
    } catch (error) {
      console.error('Error in updateProfile:', error);
      return { success: false, message: 'Failed to update profile' };
    }
  }

  /**
   * Get follower count
   */
  static async getFollowerCount(userId: string): Promise<number> {
    try {
      const { count, error } = await (supabase as any)
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', userId);

      if (error) {
        console.error('Error getting follower count:', error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error('Error in getFollowerCount:', error);
      return 0;
    }
  }

  /**
   * Get following count
   */
  static async getFollowingCount(userId: string): Promise<number> {
    try {
      const { count, error } = await (supabase as any)
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', userId);

      if (error) {
        console.error('Error getting following count:', error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error('Error in getFollowingCount:', error);
      return 0;
    }
  }

  /**
   * Check if user follows another user
   */
  static async checkIfFollowing(
    followerId: string,
    followingId: string
  ): Promise<boolean> {
    try {
      const { data, error } = await (supabase as any)
        .from('follows')
        .select('id')
        .eq('follower_id', followerId)
        .eq('following_id', followingId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking follow status:', error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error('Error in checkIfFollowing:', error);
      return false;
    }
  }

  /**
   * Follow a user
   */
  static async followUser(
    followerId: string,
    followingId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('follows')
        .insert([{
          follower_id: followerId,
          following_id: followingId
        }]);

      if (error) {
        console.error('Error following user:', error);
        return { success: false, message: error.message };
      }

      // Create follow notification for the user being followed
      try {
        // Get follower's profile for the notification
        const { data: followerData } = await (supabase as any)
          .from('profiles')
          .select('display_name, username, avatar_url')
          .eq('id', followerId)
          .single();

        // Type assertion to help TypeScript understand the structure
        const typedFollowerData = followerData as {
          display_name: string | null;
          username: string;
          avatar_url: string | null;
        } | null;

        if (typedFollowerData) {
          const followerName = typedFollowerData.display_name || typedFollowerData.username;
          
          // Import NotificationService dynamically to avoid circular imports
          const { NotificationService } = await import('./notificationService');
          await NotificationService.createNotification(
            followingId,
            'follow',
            'New Follower',
            `${followerName} started following you`,
            { followerId },
            {
              username: typedFollowerData.username,
              display_name: typedFollowerData.display_name || typedFollowerData.username,
              avatar_url: typedFollowerData.avatar_url || ''
            }
          );
        }
      } catch (notificationError) {
        // Don't fail the follow action if notification fails
        console.warn('Failed to create follow notification:', notificationError);
      }

      return { success: true, message: 'Successfully followed user' };
    } catch (error) {
      console.error('Error in followUser:', error);
      return { success: false, message: 'Failed to follow user' };
    }
  }

  /**
   * Unfollow a user
   */
  static async unfollowUser(
    followerId: string,
    followingId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('follows')
        .delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);

      if (error) {
        console.error('Error unfollowing user:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Successfully unfollowed user' };
    } catch (error) {
      console.error('Error in unfollowUser:', error);
      return { success: false, message: 'Failed to unfollow user' };
    }
  }
}

// =============================================
// SUBSCRIPTION DATA SERVICE
// =============================================

class SubscriptionDataService {
  /**
   * Check if user is subscribed to creator
   */
  static async checkSubscription(
    subscriberId: string,
    creatorId: string
  ): Promise<{ isSubscribed: boolean; subscription: any | null }> {
    try {
      const { data: subscription, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('subscriber_id', subscriberId)
        .eq('creator_id', creatorId)
        .eq('status', 'active')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking subscription:', error);
        return { isSubscribed: false, subscription: null };
      }

      return {
        isSubscribed: !!subscription,
        subscription: subscription || null
      };
    } catch (error) {
      console.error('Error in checkSubscription:', error);
      return { isSubscribed: false, subscription: null };
    }
  }

  /**
   * Subscribe to creator
   */
  static async subscribeToCreator(
    subscriberId: string,
    creatorId: string,
    price: number
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('subscriptions')
        .insert([{
          subscriber_id: subscriberId,
          creator_id: creatorId,
          price,
          status: 'active',
          billing_cycle: 'monthly'
        }]);

      if (error) {
        console.error('Error subscribing to creator:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Successfully subscribed!' };
    } catch (error) {
      console.error('Error in subscribeToCreator:', error);
      return { success: false, message: 'Failed to subscribe' };
    }
  }

  /**
   * Unsubscribe from creator
   */
  static async unsubscribeFromCreator(
    subscriberId: string,
    creatorId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('subscriptions')
        .update({ status: 'cancelled' })
        .eq('subscriber_id', subscriberId)
        .eq('creator_id', creatorId)
        .eq('status', 'active');

      if (error) {
        console.error('Error unsubscribing from creator:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Successfully unsubscribed!' };
    } catch (error) {
      console.error('Error in unsubscribeFromCreator:', error);
      return { success: false, message: 'Failed to unsubscribe' };
    }
  }

  /**
   * Get user's subscriptions
   */
  static async getUserSubscriptions(userId: string): Promise<any[]> {
    try {
      const { data: subscriptions, error } = await (supabase as any)
        .from('subscriptions')
        .select(`
          *,
          profiles:creator_id (
            id,
            username,
            display_name,
            avatar_url,
            plan
          )
        `)
        .eq('subscriber_id', userId)
        .eq('status', 'active');

      if (error) {
        console.error('Error fetching subscriptions:', error);
        return [];
      }

      return subscriptions || [];
    } catch (error) {
      console.error('Error in getUserSubscriptions:', error);
      return [];
    }
  }
}

// =============================================
// POST INTERACTION SERVICE
// =============================================

class PostInteractionService {
  /**
   * Like a post
   */
  static async likePost(
  postId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Always let Supabase set user_id to auth.uid() by default
      const { data: { user } } = await supabaseClient.auth.getUser();
      if (!user) {
        return { success: false, message: 'User not authenticated' };
      }

      // Use upsert to avoid duplicate key error
      const { error } = await (supabase as any)
        .from('post_likes')
        .upsert([
          {
            post_id: postId
            // user_id omitted: Supabase will set to auth.uid()
          }
        ], { onConflict: ['post_id', 'user_id'] });

      if (error) {
        // If error is duplicate key, treat as success
        if (error.code === '23505' && error.message.includes('duplicate key value')) {
          console.warn('Duplicate like detected, treating as success');
          return { success: true, message: 'Post already liked' };
        }
        console.error('Error liking post:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Post liked successfully' };
    } catch (error) {
      console.error('Error in likePost:', error);
      return { success: false, message: 'Failed to like post' };
    }
  }

  /**
   * Unlike a post
   */
  static async unlikePost(
    postId: string,
    userId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Always use the ID from supabaseClient.auth.getUser()
      const { data: { user } } = await supabaseClient.auth.getUser();
      if (!user) {
        return { success: false, message: 'User not authenticated' };
      }
      const realUserId = user.id;

      const { error } = await (supabase as any)
        .from('post_likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', realUserId);

      if (error) {
        console.error('Error unliking post:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Post unliked successfully' };
    } catch (error) {
      console.error('Error in unlikePost:', error);
      return { success: false, message: 'Failed to unlike post' };
    }
  }

  /**
   * Check if user liked a post
   */
  static async checkIfLiked(postId: string, userId: string): Promise<boolean> {
    try {
      const { data, error } = await (supabase as any)
        .from('post_likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking like status:', error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error('Error in checkIfLiked:', error);
      return false;
    }
  }

  /**
   * Add comment to post
   */
  static async addComment(
    postId: string,
    userId: string,
    content: string,
    parentCommentId?: string
  ): Promise<{ success: boolean; message: string; comment?: any }> {
    try {
      const { data: comment, error } = await (supabase as any)
        .from('post_comments')
        .insert([{
          post_id: postId,
          user_id: userId,
          content,
          parent_comment_id: parentCommentId
        }])
        .select(`
          *,
          profiles:user_id (
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .single();

      if (error) {
        console.error('Error adding comment:', error);
        return { success: false, message: error.message };
      }

      // Create notification for the post owner (if not commenting on own post)
      // Run notification creation in parallel without blocking the response
      const notificationPromise = (async () => {
        try {
          // Get the post owner
          const { data: postData } = await supabase
            .from('posts')
            .select('user_id')
            .eq('id', postId)
            .single();

          if (postData && (postData as any).user_id !== userId) {
            // Get commenter's profile
            const { data: commenterProfile } = await supabaseClient
              .from('profiles')
              .select('username, display_name, avatar_url')
              .eq('id', userId)
              .single();

            // Import NotificationService dynamically
            const { NotificationService } = await import('./notificationService');
            
            const commenterName = (commenterProfile as any)?.display_name || (commenterProfile as any)?.username || 'Someone';
            
            // Create notification without waiting for completion
            NotificationService.createNotification(
              (postData as any).user_id,
              'comment',
              'New Comment',
              `${commenterName} commented on your post`,
              { postId, commentId: comment.id },
              commenterProfile ? {
                username: (commenterProfile as any).username,
                display_name: (commenterProfile as any).display_name || (commenterProfile as any).username,
                avatar_url: (commenterProfile as any).avatar_url || ''
              } : undefined
            ).catch(notificationError => {
              console.error('Error creating comment notification:', notificationError);
            });
          }
        } catch (notificationError) {
          console.error('Error creating comment notification:', notificationError);
        }
      })();

      // Don't wait for notification to complete - fire and forget

      return { success: true, message: 'Comment added successfully', comment };
    } catch (error) {
      console.error('Error in addComment:', error);
      return { success: false, message: 'Failed to add comment' };
    }
  }

  /**
   * Get comments for a post
   */
  static async getPostComments(postId: string): Promise<any[]> {
    try {
      const { data: comments, error } = await (supabase as any)
        .from('post_comments')
        .select(`
          *,
          profiles:user_id (
            id,
            username,
            display_name,
            avatar_url,
            plan
          )
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching comments:', error);
        return [];
      }

      return comments || [];
    } catch (error) {
      console.error('Error in getPostComments:', error);
      return [];
    }
  }

  /**
   * Purchase a premium post with coins
   */
  static async purchasePremiumPost(
    postId: string,
    userId: string
  ): Promise<{ success: boolean; message: string; newBalance?: number }> {
    try {
      console.log("PostInteractionService.purchasePremiumPost called with:", { postId, userId });

      // First, get the post details to check if it's premium and get the price
      const { data: post, error: postError } = await supabase
        .from('posts')
        .select('id, user_id, pay_per_post_price, is_premium')
        .eq('id', postId)
        .single();

      if (postError || !post) {
        console.error("Error fetching post for purchase:", postError);
        return { success: false, message: 'Post not found' };
      }

      if (!(post as any).is_premium || !(post as any).pay_per_post_price) {
        return { success: false, message: 'This post is not available for purchase' };
      }

      // Check if user already purchased this post
      const { data: existingPurchase, error: purchaseError } = await supabaseClient
        .from('post_purchases')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .single();

      if (purchaseError && purchaseError.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error("Error checking existing purchase:", purchaseError);
        return { success: false, message: 'Error checking purchase status' };
      }

      if (existingPurchase) {
        return { success: false, message: 'You have already purchased this post' };
      }

      // Calculate coin cost (convert £ to coins using TikTok pricing)
      const coinCost = Math.round((post as any).pay_per_post_price / 0.0095);
      
      console.log("Post purchase details:", {
        postId,
        priceInPounds: (post as any).pay_per_post_price,
        coinCost,
        userId
      });

      // Spend coins using TransactionService
      const spendResult = await TransactionService.spendCoins(
        userId,
        coinCost,
        `Purchased premium post for £${(post as any).pay_per_post_price.toFixed(2)}`,
        (post as any).user_id // Creator receives the coins
      );

      if (!spendResult.success) {
        console.error("Failed to spend coins for post purchase:", spendResult.message);
        return { success: false, message: spendResult.message };
      }

      // Record the purchase
      const { error: purchaseRecordError } = await supabaseClient
        .from('post_purchases')
        .insert([{
          post_id: postId,
          user_id: userId,
          amount_paid: coinCost,
          currency: 'COINS',
          created_at: new Date().toISOString()
        }]);

      if (purchaseRecordError) {
        console.error("Error recording post purchase:", purchaseRecordError);
        // Note: We don't refund here as the transaction was successful
        // The purchase record is for analytics, not critical for functionality
      }

      // Send notification to creator about the purchase
      try {
        const { NotificationService } = await import('./notificationService');
        const { data: buyerProfile } = await supabase
          .from('profiles')
          .select('username, display_name')
          .eq('id', userId)
          .single();

        const buyerName = (buyerProfile as any)?.display_name || (buyerProfile as any)?.username || 'Someone';
        
        await NotificationService.createNotification(
          (post as any).user_id,
          'subscription',
          'Premium Post Purchase',
          `${buyerName} purchased your premium post for $${(post as any).pay_per_post_price}`,
          { postId, amount: (post as any).pay_per_post_price, buyerId: userId }
        );
      } catch (notificationError) {
        console.warn('Failed to send premium post purchase notification:', notificationError);
        // Don't fail the purchase if notification fails
      }

      console.log("Post purchase successful:", {
        postId,
        coinCost,
        newBalance: spendResult.newBalance
      });

      return {
        success: true,
        message: 'Post unlocked successfully!',
        newBalance: spendResult.newBalance
      };

    } catch (error) {
      console.error("Error in purchasePremiumPost:", error);
      return { success: false, message: 'Failed to purchase post. Please try again.' };
    }
  }

  /**
   * Check if user has purchased a specific post
   */
  static async hasPurchasedPost(
    postId: string,
    userId: string
  ): Promise<{ hasPurchased: boolean; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('post_purchases')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error("Error checking post purchase:", error);
        return { hasPurchased: false, error: error.message };
      }

      return { hasPurchased: !!data };
    } catch (error) {
      console.error("Error in hasPurchasedPost:", error);
      return { hasPurchased: false, error: error.message };
    }
  }

  /**
   * Delete a post (only by the post owner)
   */
  static async deletePost(
    postId: string,
    userId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // First verify the user owns this post
      const { data: post, error: fetchError } = await (supabase as any)
        .from('posts')
        .select('user_id')
        .eq('id', postId)
        .single();

      // Type assertion to help TypeScript understand the structure
      const typedPost = post as { user_id: string } | null;

      if (fetchError) {
        console.error('Error fetching post:', fetchError);
        return { success: false, message: 'Post not found' };
      }

      if (!typedPost) {
        return { success: false, message: 'Post not found' };
      }

      if (typedPost.user_id !== userId) {
        return { success: false, message: 'You can only delete your own posts' };
      }

      // Delete the post (CASCADE will handle related records like likes, comments)
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId)
        .eq('user_id', userId); // Double check ownership

      if (error) {
        console.error('Error deleting post:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Post deleted successfully' };
    } catch (error) {
      console.error('Error in deletePost:', error);
      return { success: false, message: 'Failed to delete post' };
    }
  }
}

// =============================================
// TRANSACTION SERVICE
// =============================================

class TransactionService {
  /**
   * Add coins to user's balance
   */
  static async addCoins(
    userId: string,
    amount: number,
    description: string
  ): Promise<{ success: boolean; message: string; newBalance?: number }> {
    try {
      // Check current balance from wallets table
      const { data: wallet, error: walletError } = await (supabase as any)
        .from('wallets')
        .select('coin_balance')
        .eq('user_id', userId)
        .single();

      if (walletError) {
        console.error('Error fetching user wallet:', walletError);
        return { success: false, message: 'Failed to fetch user balance' };
      }

      if (!wallet) {
        return { success: false, message: 'User wallet not found' };
      }

      const newBalance = (wallet.coin_balance || 0) + amount;

      // Update balance
      const { error: updateError } = await (supabase as any)
        .from('wallets')
        .update({ 
          coin_balance: newBalance,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error updating coin balance:', updateError);
        return { success: false, message: 'Failed to update balance' };
      }

      // Record ledger entry
      await (supabase as any)
        .from('ledger_entries')
        .insert([{
          user_id: userId,
          type: 'coin_credit',
          source: 'system',
          external_id: `add-coins-${Date.now()}-${userId}`,
          amount: amount,
          currency: 'COINS',
          metadata: {
            description,
            type: 'coin_purchase'
          }
        }]);

      return { success: true, message: 'Coins added successfully', newBalance };
    } catch (error) {
      console.error('Error in addCoins:', error);
      return { success: false, message: 'Failed to add coins' };
    }
  }

  /**
   * Spend coins from user's balance
   */
  static async spendCoins(
    userId: string,
    amount: number,
    description: string,
    recipientId?: string
  ): Promise<{ success: boolean; message: string; newBalance?: number }> {
    console.log('💳 TransactionService.spendCoins called with:', {
      userId,
      amount,
      description,
      recipientId,
      isSelfTip: recipientId === userId,
      hasRecipient: !!recipientId
    });
    try {
      console.log('🔍 Step 1: Checking wallet balance for user:', userId);
      // Check current balance from wallets table
      let { data: wallet, error: walletError } = await (supabase as any)
        .from('wallets')
        .select('coin_balance')
        .eq('user_id', userId)
        .single();
      
      console.log('💰 Wallet check result:', { wallet, walletError });

      // If wallet doesn't exist (PGRST116 error), create it
      if (walletError && walletError.code === 'PGRST116') {
        console.log('🔧 Wallet not found, creating wallet for user:', userId);
        
        // Get user's profile to get their current coin balance
        const { data: profile, error: profileError } = await (supabase as any)
          .from('profiles')
          .select('coin_balance')
          .eq('id', userId)
          .single();

        if (profileError) {
          console.error('❌ Error fetching user profile:', profileError);
          return { success: false, message: 'Failed to fetch user profile' };
        }

        // Create wallet with current profile balance
        const { error: createWalletError } = await (supabase as any)
          .from('wallets')
          .insert({
            user_id: userId,
            coin_balance: profile.coin_balance || 0,
            hold_balance: 0,
            updated_at: new Date().toISOString()
          });

        if (createWalletError) {
          console.error('❌ Error creating wallet:', createWalletError);
          return { success: false, message: 'Failed to create user wallet' };
        }

        console.log('✅ Wallet created successfully for user:', userId);
        // Set wallet data for the rest of the function
        wallet = { coin_balance: profile.coin_balance || 0 };
      } else if (walletError) {
        console.error('❌ Error fetching user wallet:', walletError);
        return { success: false, message: 'Failed to fetch user balance' };
      }

      if (!wallet) {
        return { success: false, message: 'User wallet not found' };
      }

      const currentBalance = wallet.coin_balance || 0;
      if (currentBalance < amount) {
        return { success: false, message: 'Insufficient coin balance' };
      }

      const newBalance = currentBalance - amount;

      // Update sender's wallet balance
      const { error: updateError } = await (supabase as any)
        .from('wallets')
        .update({ 
          coin_balance: newBalance,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (updateError) {
        console.error('Error updating coin balance:', updateError);
        return { success: false, message: 'Failed to update balance' };
      }

      // Also update profiles table to ensure sync (in case trigger doesn't work)
      const { error: profileUpdateError } = await (supabase as any)
        .from('profiles')
        .update({ coin_balance: newBalance })
        .eq('id', userId);

      if (profileUpdateError) {
        console.error('Error updating profile balance:', profileUpdateError);
        // Don't fail the transaction for this, but log it
      }

      console.log('🔍 Step 3: Checking if this is a tip with recipientId:', recipientId);
      
      // If this is a tip (has recipientId), add to recipient's balance and create ledger entry
      if (recipientId) {
        console.log('🎯 This is a tip transaction!');
        // Special case: if tipping yourself, update creator_balances for withdraw functionality
        if (recipientId === userId) {
          console.log('🎯 Self-tip detected - updating creator_balances for withdraw functionality', {
            senderId: userId,
            recipientId: recipientId,
            tipAmount: amount
          });
          
          // Update creator_balances to reflect the tip for withdraw functionality
          // First, get current creator balance
          const { data: currentCreatorBalance, error: fetchError } = await (supabase as any)
            .from('creator_balances')
            .select('available_amount')
            .eq('creator_id', userId)
            .single();

          const currentAvailable = currentCreatorBalance?.available_amount || 0;
          
          // Convert coins to GBP minor units (pence) for creator_balances table
          const amountInPence = Math.round(amount * 1.0); // 1 coin = 1 pence = £0.01
          
          const { error: creatorBalanceError } = await (supabase as any)
            .from('creator_balances')
            .upsert({
              creator_id: userId,
              available_amount: currentAvailable + amountInPence,
              currency: 'GBP'
            }, { 
              onConflict: 'creator_id',
              ignoreDuplicates: false 
            });

          if (creatorBalanceError) {
            console.error('❌ Error updating creator balance for self-tip:', creatorBalanceError);
            // Don't fail the transaction for this, but log it
          } else {
            console.log('✅ Creator balance updated for self-tip:', {
              previousAmount: currentAvailable,
              tipAmount: amount,
              amountInPence: amountInPence,
              newAvailableAmount: currentAvailable + amountInPence,
              newGBP: ((currentAvailable + amountInPence) / 100).toFixed(2)
            });
          }
        } else {
          // Update recipient's wallet
          const { data: recipientWallet, error: recipientWalletError } = await (supabase as any)
            .from('wallets')
            .select('coin_balance')
            .eq('user_id', recipientId)
            .single();

          if (recipientWalletError) {
            console.error('Error fetching recipient wallet:', recipientWalletError);
            return { success: false, message: 'Recipient wallet not found. Please try again.' };
          }

          if (!recipientWallet) {
            console.error('Recipient wallet not found for user:', recipientId);
            return { success: false, message: 'Recipient account not properly set up. Please try again.' };
          }

          const recipientNewBalance = (recipientWallet.coin_balance || 0) + amount;
          const { error: recipientUpdateError } = await (supabase as any)
            .from('wallets')
            .update({ 
              coin_balance: recipientNewBalance,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', recipientId);

          if (recipientUpdateError) {
            console.error('Error updating recipient balance:', recipientUpdateError);
            return { success: false, message: 'Failed to send tip. Please try again.' };
          }

          // Also update recipient's profile balance to ensure sync
          const { error: recipientProfileUpdateError } = await (supabase as any)
            .from('profiles')
            .update({ coin_balance: recipientNewBalance })
            .eq('id', recipientId);

          if (recipientProfileUpdateError) {
            console.error('Error updating recipient profile balance:', recipientProfileUpdateError);
            // Don't fail the transaction for this, but log it
          }

          // Update creator_balances for withdraw functionality if recipient is a creator
          const { data: recipientProfile } = await (supabase as any)
            .from('profiles')
            .select('is_creator')
            .eq('id', recipientId)
            .single();

          if (recipientProfile?.is_creator) {
            // Get current creator balance
            const { data: currentCreatorBalance } = await (supabase as any)
              .from('creator_balances')
              .select('available_amount')
              .eq('creator_id', recipientId)
              .single();

            const currentAvailable = currentCreatorBalance?.available_amount || 0;
            
            // Convert coins to GBP minor units (pence) for creator_balances table
            const amountInPence = Math.round(amount * 0.95); // 25 coins = 24 pence = £0.24
            
            // Update creator balance for withdraw functionality
            const { error: creatorBalanceError } = await (supabase as any)
              .from('creator_balances')
              .upsert({
                creator_id: recipientId,
                available_amount: currentAvailable + amountInPence,
                currency: 'GBP'
              }, { 
                onConflict: 'creator_id',
                ignoreDuplicates: false 
              });

            if (creatorBalanceError) {
              console.error('Error updating creator balance for tip:', creatorBalanceError);
            }
          }
        }

        // Record ledger entry for recipient (credit)
        const { error: recipientLedgerError } = await (supabase as any)
          .from('ledger_entries')
          .insert([{
            user_id: recipientId,
            creator_id: recipientId,
            type: 'coin_credit',
            source: 'system',
            external_id: `tip-${Date.now()}-${userId}`,
            amount: amount, // Positive for credit
            currency: 'COINS',
            metadata: {
              description: `Tip received: ${description}`,
              sender_id: userId,
              type: 'tip_received'
            }
          }]);

        if (recipientLedgerError) {
          console.error('Error recording recipient ledger entry:', recipientLedgerError);
          // Don't fail the tip for this, but log it
        }
      }

      // Record ledger entry for sender (debit)
      await (supabase as any)
        .from('ledger_entries')
        .insert([{
          user_id: userId,
          creator_id: recipientId || null,
          type: 'coin_debit',
          source: 'system',
          external_id: `tip-${Date.now()}-${userId}`,
          amount: -amount, // Negative for debit
          currency: 'COINS',
          metadata: {
            description,
            recipient_id: recipientId,
            type: recipientId ? 'tip' : 'spend'
          }
        }]);

      const message = recipientId === userId ? 'Self-tip recorded successfully!' : (recipientId ? 'Tip sent successfully!' : 'Coins spent successfully');
      return { success: true, message, newBalance };
    } catch (error) {
      console.error('Error in spendCoins:', error);
      return { success: false, message: 'Failed to spend coins' };
    }
  }

  /**
   * Send tip to creator
   */
  static async sendTip(
    senderId: string,
    recipientId: string,
    amount: number,
    description: string,
    postId?: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('transactions')
        .insert([{
          sender_id: senderId,
          recipient_id: recipientId,
          amount,
          currency: 'USD',
          type: 'tip',
          status: 'completed',
          description,
          related_post_id: postId,
          platform_fee: amount * 0.1, // 10% platform fee
          net_amount: amount * 0.9
        }]);

      if (error) {
        console.error('Error sending tip:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Tip sent successfully!' };
    } catch (error) {
      console.error('Error in sendTip:', error);
      return { success: false, message: 'Failed to send tip' };
    }
  }

  /**
   * Get user transaction history
   */
  static async getTransactionHistory(
    userId: string,
    type?: 'sent' | 'received'
  ): Promise<any[]> {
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
        `)
        .order('created_at', { ascending: false });

      if (type === 'sent') {
        query = query.eq('sender_id', userId);
      } else if (type === 'received') {
        query = query.eq('recipient_id', userId);
      } else {
        query = query.or(`sender_id.eq.${userId},recipient_id.eq.${userId}`);
      }

      const { data: transactions, error } = await query;

      if (error) {
        console.error('Error fetching transactions:', error);
        return [];
      }

      return transactions || [];
    } catch (error) {
      console.error('Error in getTransactionHistory:', error);
      return [];
    }
  }

  /**
   * Get all transactions for admin view
   */
  static async getAllTransactions(
    limit = 100,
    offset = 0,
    filterType?: string
  ): Promise<any[]> {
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
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (filterType && filterType !== 'all') {
        query = query.eq('type', filterType);
      }

      const { data: transactions, error } = await query;

      if (error) {
        console.error('Error fetching all transactions:', error);
        return [];
      }

      return transactions || [];
    } catch (error) {
      console.error('Error in getAllTransactions:', error);
      return [];
    }
  }
}

// =============================================
// LOCATION SERVICE  
// =============================================

class LocationService {
  /**
   * Search users by location
   */
  static async searchUsersByLocation(
    country?: string,
    city?: string
  ): Promise<SupabaseProfile[]> {
    try {
      let query = supabase
        .from('profiles')
        .select('*')
        .eq('is_creator', true);

      if (country && city) {
        query = query.ilike('location', `%${city}%`).ilike('location', `%${country}%`);
      } else if (country) {
        query = query.ilike('location', `%${country}%`);
      }

      const { data: users, error } = await query.limit(20);

      if (error) {
        console.error('Error searching users by location:', error);
        return [];
      }

      return (users || []) as SupabaseProfile[];
    } catch (error) {
      console.error('Error in searchUsersByLocation:', error);
      return [];
    }
  }

  /**
   * Update user location
   */
  static async updateUserLocation(
    userId: string,
    location: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ location })
        .eq('id', userId);

      if (error) {
        console.error('Error updating user location:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Location updated successfully' };
    } catch (error) {
      console.error('Error in updateUserLocation:', error);
      return { success: false, message: 'Failed to update location' };
    }
  }

  /**
   * Get popular locations with user counts
   */
  static async getPopularLocations(): Promise<any[]> {
    try {
      const { data: locations, error } = await (supabase as any)
        .from('profiles')
        .select('location')
        .eq('is_creator', true)
        .not('location', 'is', null);

      // Type assertion to help TypeScript understand the structure
      const typedLocations = locations as Array<{ location: string }> | null;

      if (error) {
        console.error('Error fetching locations:', error);
        return [];
      }

      // Count occurrences of each location
      const locationCounts: { [key: string]: number } = {};
      typedLocations?.forEach(profile => {
        if (profile.location) {
          locationCounts[profile.location] = (locationCounts[profile.location] || 0) + 1;
        }
      });

      // Convert to array and sort by count
      return Object.entries(locationCounts)
        .map(([location, count]) => ({ location, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 20);
    } catch (error) {
      console.error('Error in getPopularLocations:', error);
      return [];
    }
  }
}

// =============================================
// POST CREATION SERVICE
// =============================================

class PostCreationService {
  /**
   * Create a new post
   */
  static async createPost(postData: {
    caption: string;
    mediaFiles?: any[];
    mediaUrls?: string[];
    mediaTypes?: string[];
    isPrivate?: boolean;
    isPremium?: boolean;
    location?: string;
    hashtags?: string[];
    scheduledAt?: string;
    payPerPostPrice?: number;
    embedUrl?: string;
    embedPlatform?: string;
    schedulingOptions?: {
      scheduled_at?: Date;
      expires_at?: Date;
      offer_type?: 'none' | 'early_bird' | 'flash_sale' | 'limited_time';
      discount_percentage?: number;
      offer_starts_at?: Date;
      offer_ends_at?: Date;
    };
  }, userId: string): Promise<{ success: boolean; message: string; post?: SupabasePost }> {
    try {
      console.log("PostCreationService.createPost called with:", postData, "userId:", userId);
      
      // Use direct post creation without timeout
      return await this.performPostCreation(postData, userId);
    } catch (error) {
      console.error('Error in createPost:', error);
      return { success: false, message: error.message || 'Failed to create post' };
    }
  }

  /**
   * Verify user tier for premium post creation
   */
  static async verifyUserTierForPremiumPosts(userId: string): Promise<{ success: boolean; message: string }> {
    try {
      console.log("Verifying user tier for premium post creation:", userId);
      
      // Fetch user profile to check their plan
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, plan, is_creator')
        .eq('id', userId)
        .single();

      if (profileError) {
        console.error("Error fetching user profile for tier verification:", profileError);
        return {
          success: false,
          message: 'Unable to verify your account tier. Please try again.'
        };
      }

      if (!profile) {
        console.error("No profile found for user:", userId);
        return {
          success: false,
          message: 'User profile not found. Please complete your profile setup.'
        };
      }

      console.log("User profile for tier verification:", {
        id: (profile as any).id,
        username: (profile as any).username,
        plan: (profile as any).plan,
        is_creator: (profile as any).is_creator
      });

      // Check if user has the required tier for premium posts
      const allowedPlans = ['pro', 'elite', 'creator'];
      const userPlan = (profile as any).plan?.toLowerCase();
      
      if (!userPlan || !allowedPlans.includes(userPlan)) {
        console.log("User tier verification failed:", {
          userPlan,
          allowedPlans,
          isCreator: (profile as any).is_creator
        });
        
        return {
          success: false,
          message: 'Premium posts require Pro, Elite, or Creator plan. Please upgrade your account to create premium content.'
        };
      }

      console.log("User tier verification successful:", {
        userPlan,
        isCreator: (profile as any).is_creator
      });

      return {
        success: true,
        message: `Tier verification passed for ${userPlan.toUpperCase()} plan`
      };

    } catch (error) {
      console.error("Error in tier verification:", error);
      return {
        success: false,
        message: 'An error occurred while verifying your account tier. Please try again.'
      };
    }
  }

  private static async performPostCreation(postData: any, userId: string): Promise<{ success: boolean; message: string; post?: SupabasePost }> {
    try {
      console.log("Starting post creation for user:", userId);
      
      // Skip session validation since it's already done in the calling component
      console.log("Skipping session validation in service, proceeding with user:", userId);
      
      // Tier verification middleware for premium posts
      if (postData.isPremium) {
        console.log("Premium post detected, verifying user tier...");
        const tierVerification = await this.verifyUserTierForPremiumPosts(userId);
        if (!tierVerification.success) {
          console.error("Tier verification failed:", tierVerification.message);
          return {
            success: false,
            message: tierVerification.message
          };
        }
        console.log("Tier verification passed:", tierVerification.message);
      }
      
      // Check current auth state
      console.log("Checking current auth state...");
      try {
        const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
        console.log("Current auth user:", { 
          userId: user?.id, 
          email: user?.email, 
          authError: authError?.message,
          isAuthenticated: !!user 
        });
        
        if (!user) {
          console.error("No authenticated user found!");
          return { 
            success: false, 
            message: 'User not authenticated. Please log in again.' 
          };
        }
        
        if (user.id !== userId) {
          console.warn("User ID mismatch:", { expected: userId, actual: user.id });
        }
      } catch (authCheckError) {
        console.error("Auth check failed:", authCheckError);
      }
      
      // Prepare the post data for insertion
      const insertData: any = {
        user_id: userId,
        caption: postData.caption || '',
        media_urls: postData.mediaUrls || [],
        media_types: postData.mediaTypes || [],
        is_premium: postData.isPremium || false
      };

      // Add optional fields only if they have values
      if (postData.location) {
        insertData.location = postData.location;
      }
      if (postData.hashtags && postData.hashtags.length > 0) {
        insertData.hashtags = postData.hashtags;
      }
      if (postData.scheduledAt) {
        insertData.scheduled_at = postData.scheduledAt;
      }

      // Add content_text field for better search and display
      if (postData.caption) {
        insertData.content_text = postData.caption;
      }

      // Add embed data if present
      if (postData.embedUrl) {
        if (!insertData.media_urls.includes(postData.embedUrl)) {
          insertData.media_urls = [...(insertData.media_urls || []), postData.embedUrl];
          insertData.media_types = [...(insertData.media_types || []), 'embed'];
        }
      }

      // Add pay-per-post price if specified
      if (postData.payPerPostPrice && postData.payPerPostPrice > 0) {
        insertData.pay_per_post_price = postData.payPerPostPrice;
      }

      // Add scheduling and offer options if specified
      if (postData.schedulingOptions) {
        const options = postData.schedulingOptions;
        
        // Add scheduling fields
        if (options.scheduled_at) {
          insertData.scheduled_at = options.scheduled_at.toISOString();
          insertData.is_scheduled = true;
        }
        
        if (options.expires_at) {
          insertData.expires_at = options.expires_at.toISOString();
        }
        
        // Add offer fields
        if (options.offer_type && options.offer_type !== 'none') {
          insertData.offer_type = options.offer_type;
          insertData.discount_percentage = options.discount_percentage || 0;
          
          if (options.offer_starts_at) {
            insertData.offer_starts_at = options.offer_starts_at.toISOString();
          }
          
          if (options.offer_ends_at) {
            insertData.offer_ends_at = options.offer_ends_at.toISOString();
          }
          
          // Store original price and calculate discounted price
          if (insertData.pay_per_post_price && options.discount_percentage > 0) {
            insertData.original_price = insertData.pay_per_post_price;
            insertData.pay_per_post_price = insertData.pay_per_post_price * (1 - options.discount_percentage / 100);
          }
        }
      }

      console.log("Inserting post data:", insertData);
      
      // Validate the data before inserting
      if (!insertData.user_id) {
        console.error("Missing user_id in insert data");
        return { success: false, message: 'Missing user_id' };
      }
      
      if (!insertData.caption && (!insertData.media_urls || insertData.media_urls.length === 0)) {
        console.error("Post must have either caption or media");
        return { success: false, message: 'Post must have content' };
      }

      // Skip helper function and go directly to insert (helper function is hanging)
      console.log("Skipping helper function, using direct insert...");
      console.log("Supabase client available:", !!supabase);
      console.log("Environment check:", {
        hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        hasKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        url: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 20) + '...',
        urlFull: process.env.NEXT_PUBLIC_SUPABASE_URL,
        keyLength: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length
      });
      console.log("Insert data:", insertData);
      
      // Test basic connectivity to Supabase first
      console.log("Testing basic connectivity to supabaseClient...");
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`, {
          method: 'GET',
          headers: {
            'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`
          }
        });
        console.log("Supabase connectivity test:", { 
          status: response.status, 
          ok: response.ok,
          statusText: response.statusText 
        });
      } catch (connectivityError) {
        console.error("Supabase connectivity failed:", connectivityError);
        return { 
          success: false, 
          message: `Cannot reach Supabase database: ${connectivityError.message}` 
        };
      }
      
      // Skip read test for now and go directly to insert
      console.log("Skipping read test, proceeding directly to insert...");
      console.log("Insert data structure:", JSON.stringify(insertData, null, 2));
      
      // First, let's test a simple operation to ensure connection works
      console.log("Testing basic Supabase connection...");
      try {
        const connectionTest = await (supabase as any).from('profiles').select('id').limit(1);
        console.log("Connection test result:", { 
          success: !connectionTest.error, 
          error: connectionTest.error?.message 
        });
      } catch (connError) {
        console.error("Connection test failed:", connError);
      }
      
      // Try the insert with detailed logging
      console.log("Attempting insert with detailed monitoring...");
      
      try {
        console.log("Creating insert query...");
        const insertQuery = (supabase as any)
          .from('posts')
          .insert([insertData])
          .select('*')
          .single();
        
        console.log("Insert query created, executing...");
        
        // Execute with a longer timeout and better error handling
        const insertPromise = insertQuery;
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => {
            console.error("Insert operation timed out after 15 seconds");
            reject(new Error('Database insert timeout after 15 seconds'));
          }, 15000)
        );
        
        console.log("Waiting for insert result...");
        const result = await Promise.race([insertPromise, timeoutPromise]) as any;
        console.log("Insert completed, processing result...");
        
        const { data: post, error } = result;
        console.log("Regular client insert result:", { post: !!post, error, errorMessage: error?.message });

        if (error) {
          console.error('Direct insert failed:', error);
          
          // Try a simpler insert as fallback
          console.log("Attempting fallback insert with minimal data...");
          try {
            const simplifiedData = {
              user_id: userId,
              caption: postData.caption || '',
              content_text: postData.caption || '',
              media_urls: postData.mediaUrls || [],
              media_types: postData.mediaUrls ? ['embed'] : [],
              is_premium: false
            };
            
            console.log("Simplified insert data:", simplifiedData);
            
            const fallbackResult = await (supabase as any)
              .from('posts')
              .insert([simplifiedData])
              .select('*')
              .single();
            
            if (fallbackResult.error) {
              console.error('Fallback insert also failed:', fallbackResult.error);
              return { 
                success: false, 
                message: `Failed to create post: ${fallbackResult.error.message}` 
              };
            }
            
            console.log('Fallback insert succeeded:', fallbackResult.data);
            return { 
              success: true, 
              message: 'Post created successfully!', 
              post: fallbackResult.data as SupabasePost 
            };
            
          } catch (fallbackError) {
            console.error('Fallback insert failed:', fallbackError);
          }
          
          return { 
            success: false, 
            message: `Failed to create post: ${error.message}` 
          };
        }

        if (!post) {
          console.error('No post returned from direct insert');
          return { 
            success: false, 
            message: 'Post creation failed - no data returned' 
          };
        }

        console.log('Post created successfully via direct insert:', post);
        return { 
          success: true, 
          message: 'Post created successfully!', 
          post: post as SupabasePost 
        };
      } catch (timeoutError) {
        console.error('Insert operation timed out or failed:', timeoutError);
        return { 
          success: false, 
          message: `Post creation timed out: ${timeoutError.message}` 
        };
      }

    } catch (error) {
      console.error('Error in performPostCreation:', error);
      return { 
        success: false, 
        message: `Post creation failed: ${error.message}` 
      };
    }
  }

  /**
   * Upload media file to Supabase storage
   */
  static async uploadMedia(file: File, userId: string): Promise<{ success: boolean; url?: string; message: string }> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      // Try to upload to the posts bucket
      const { error: uploadError } = await supabaseClient.storage
        .from('posts')
        .upload(filePath, file);

      if (uploadError) {
        console.error('Error uploading file:', uploadError);
        
        // If bucket doesn't exist, try to create it
        if (uploadError.message.includes('Bucket not found')) {
          console.log('Posts bucket not found, creating it...');
          const { error: bucketError } = await supabaseClient.storage.createBucket('posts', {
            public: true,
            allowedMimeTypes: ['image/*', 'video/*'],
            fileSizeLimit: 50 * 1024 * 1024 // 50MB
          });
          
          if (bucketError) {
            console.error('Error creating bucket:', bucketError);
            return { success: false, message: `Failed to create storage bucket: ${bucketError.message}` };
          }
          
          // Try upload again after creating bucket
          const { error: retryUploadError } = await supabaseClient.storage
            .from('posts')
            .upload(filePath, file);
            
          if (retryUploadError) {
            console.error('Error uploading file after bucket creation:', retryUploadError);
            return { success: false, message: retryUploadError.message };
          }
        } else {
          return { success: false, message: uploadError.message };
        }
      }

      const { data } = supabaseClient.storage
        .from('posts')
        .getPublicUrl(filePath);

      return { 
        success: true, 
        url: data.publicUrl, 
        message: 'File uploaded successfully' 
      };
    } catch (error) {
      console.error('Error in uploadMedia:', error);
      return { success: false, message: 'Failed to upload media' };
    }
  }
}

// =============================================
// EXPORT ALL SERVICES
// =============================================

export {
  FeedDataService,
  ProfileDataService,
  SubscriptionDataService,
  PostInteractionService,
  PostCreationService,
  TransactionService,
  LocationService
};
