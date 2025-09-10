import { supabase as publicSupabase } from './_publicConfigs';
import { supabase } from '../supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface TipSnap {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  duration?: number;
  file_size?: number;
  video_format: string;
  aspect_ratio: string;
  resolution?: string;
  hashtags: string[];
  location?: string;
  likes_count: number;
  comments_count: number;
  views_count: number;
  shares_count: number;
  music_track?: string;
  original_source?: string;
  source_platform: 'tiktok' | 'instagram' | 'youtube' | 'upload';
  is_private: boolean;
  created_at: string;
  updated_at: string;
  
  // Joined data
  user?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
    plan: string;
  };
  is_liked?: boolean;
}

export interface TipSnapCreateData {
  title: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  duration?: number;
  file_size?: number;
  video_format?: string;
  aspect_ratio?: string;
  resolution?: string;
  hashtags?: string[];
  location?: string;
  music_track?: string;
  original_source?: string;
  source_platform: 'tiktok' | 'instagram' | 'youtube' | 'upload';
  is_private?: boolean;
}

export interface TipSnapComment {
  id: string;
  tipsnap_id: string;
  user_id: string;
  content: string;
  parent_comment_id?: string;
  likes_count: number;
  created_at: string;
  updated_at: string;
  user?: {
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

class TipSnapService {
  /**
   * Check if user can create TipSnaps (Pro/Elite only)
   */
  static async canCreateTipSnaps(userId: string, client?: SupabaseClient): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🔍 Checking TipSnap creation permissions for user:', userId);
      
      const supabaseClient = client || supabase;
      console.log('🔍 Using Supabase client:', supabaseClient ? 'provided' : 'fallback');
      console.log('🔍 Fetching user profile from database...');
      
      const { data: profile, error } = await supabaseClient
        .from('profiles')
        .select('id, username, plan')
        .eq('id', userId)
        .single();
      console.log('🔍 Profile fetch result:', { profile, error });

      if (error) {
        console.error('❌ Error fetching user profile:', error);
        return {
          success: false,
          message: 'Unable to verify your account. Please try again.'
        };
      }

      if (!profile) {
        return {
          success: false,
          message: 'User profile not found.'
        };
      }

      const allowedPlans = ['pro', 'elite', 'creator'];
      const userPlan = profile.plan?.toLowerCase();
      console.log('🔍 Checking user plan:', { userPlan, allowedPlans });
      
      if (!userPlan || !allowedPlans.includes(userPlan)) {
        console.log('❌ User plan not allowed:', userPlan);
        return {
          success: false,
          message: 'TipSnaps are exclusive to Pro and Elite members. Upgrade your plan to create vertical video content.'
        };
      }

      console.log('✅ TipSnap creation permission granted:', { userPlan });
      return {
        success: true,
        message: 'TipSnap creation allowed'
      };
    } catch (error) {
      console.error('❌ Error checking TipSnap permissions:', error);
      return {
        success: false,
        message: 'Error checking permissions. Please try again.'
      };
    }
  }

  /**
   * Create a new TipSnap
   */
  static async createTipSnap(
    userId: string, 
    tipSnapData: TipSnapCreateData,
    client?: SupabaseClient
  ): Promise<{ success: boolean; message: string; tipsnap?: TipSnap }> {
    try {
      console.log('🎬 Creating TipSnap:', { userId, title: tipSnapData.title });

      const supabaseClient = client || supabase;

      // First check if user can create TipSnaps
      const permissionCheck = await this.canCreateTipSnaps(userId, supabaseClient);
      if (!permissionCheck.success) {
        return permissionCheck;
      }

      // Validate video aspect ratio for vertical videos
      if (tipSnapData.aspect_ratio && !this.isVerticalAspectRatio(tipSnapData.aspect_ratio)) {
        return {
          success: false,
          message: 'TipSnaps must be vertical videos (9:16 aspect ratio or similar). Please upload a vertical video.'
        };
      }

      const { data: tipsnap, error } = await supabaseClient
        .from('tipsnaps')
        .insert({
          user_id: userId,
          title: tipSnapData.title,
          description: tipSnapData.description,
          video_url: tipSnapData.video_url,
          thumbnail_url: tipSnapData.thumbnail_url,
          duration: tipSnapData.duration,
          file_size: tipSnapData.file_size,
          video_format: tipSnapData.video_format || 'mp4',
          aspect_ratio: tipSnapData.aspect_ratio || '9:16',
          resolution: tipSnapData.resolution,
          hashtags: tipSnapData.hashtags || [],
          location: tipSnapData.location,
          music_track: tipSnapData.music_track,
          original_source: tipSnapData.original_source,
          source_platform: tipSnapData.source_platform,
          is_private: tipSnapData.is_private || false
        })
        .select(`
          *,
          user:profiles(id, username, display_name, avatar_url, plan)
        `)
        .single();

      if (error) {
        console.error('❌ Error creating TipSnap:', error);
        console.error('❌ Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        return {
          success: false,
          message: 'Failed to create TipSnap. Please try again.'
        };
      }

      console.log('✅ TipSnap created successfully:', tipsnap.id);
      return {
        success: true,
        message: 'TipSnap created successfully! Your vertical video content is now live.',
        tipsnap: tipsnap as TipSnap
      };
    } catch (error) {
      console.error('❌ Error in createTipSnap:', error);
      return {
        success: false,
        message: 'An unexpected error occurred while creating your TipSnap.'
      };
    }
  }

  /**
   * Get TipSnaps for feed (with pagination)
   */
  static async getTipSnaps(
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<{ success: boolean; data: TipSnap[]; hasMore: boolean }> {
    try {
      console.log('📱 Fetching TipSnaps:', { page, limit, userId });
      
      const offset = (page - 1) * limit;
      
      let query = supabase
        .from('tipsnaps')
        .select(`
          *,
          user:profiles(id, username, display_name, avatar_url, plan),
          is_liked:tipsnaps_likes(user_id)
        `)
        .eq('is_private', false)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      // If user is provided, include their liked status
      if (userId) {
        query = query.eq('tipsnaps_likes.user_id', userId);
      }

      const { data: tipsnaps, error } = await query;

      if (error) {
        console.error('❌ Error fetching TipSnaps:', error);
        return { success: false, data: [], hasMore: false };
      }

      // Process the data to include like status
      const processedTipSnaps = tipsnaps?.map(tipsnap => ({
        ...tipsnap,
        is_liked: Array.isArray(tipsnap.is_liked) ? tipsnap.is_liked.length > 0 : false
      })) || [];

      // Check if there are more TipSnaps
      const hasMore = tipsnaps?.length === limit;

      console.log('✅ TipSnaps fetched:', { count: processedTipSnaps.length, hasMore });
      return {
        success: true,
        data: processedTipSnaps,
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getTipSnaps:', error);
      return { success: false, data: [], hasMore: false };
    }
  }

  /**
   * Toggle like on a TipSnap
   */
  static async toggleLike(
    tipSnapId: string,
    userId: string
  ): Promise<{ success: boolean; isLiked: boolean; likesCount: number }> {
    try {
      console.log('❤️ Toggling TipSnap like:', { tipSnapId, userId });

      // Check if already liked
      const { data: existingLike } = await supabase
        .from('tipsnaps_likes')
        .select('id')
        .eq('tipsnap_id', tipSnapId)
        .eq('user_id', userId)
        .single();

      if (existingLike) {
        // Unlike
        const { error } = await supabase
          .from('tipsnaps_likes')
          .delete()
          .eq('tipsnap_id', tipSnapId)
          .eq('user_id', userId);

        if (error) {
          console.error('❌ Error unliking TipSnap:', error);
          return { success: false, isLiked: false, likesCount: 0 };
        }

        // Get updated likes count
        const { data: tipsnap } = await supabase
          .from('tipsnaps')
          .select('likes_count')
          .eq('id', tipSnapId)
          .single();

        return {
          success: true,
          isLiked: false,
          likesCount: tipsnap?.likes_count || 0
        };
      } else {
        // Like
        const { error } = await supabase
          .from('tipsnaps_likes')
          .insert({
            tipsnap_id: tipSnapId,
            user_id: userId
          });

        if (error) {
          console.error('❌ Error liking TipSnap:', error);
          return { success: false, isLiked: false, likesCount: 0 };
        }

        // Get updated likes count
        const { data: tipsnap } = await supabase
          .from('tipsnaps')
          .select('likes_count')
          .eq('id', tipSnapId)
          .single();

        return {
          success: true,
          isLiked: true,
          likesCount: tipsnap?.likes_count || 0
        };
      }
    } catch (error) {
      console.error('❌ Error in toggleLike:', error);
      return { success: false, isLiked: false, likesCount: 0 };
    }
  }

  /**
   * Record a view for analytics
   */
  static async recordView(
    tipSnapId: string,
    userId?: string,
    viewDuration?: number,
    watchedToEnd?: boolean
  ): Promise<{ success: boolean }> {
    try {
      const { error } = await supabase
        .from('tipsnaps_views')
        .insert({
          tipsnap_id: tipSnapId,
          user_id: userId,
          view_duration: viewDuration,
          watched_to_end: watchedToEnd || false
        });

      if (error) {
        console.error('❌ Error recording TipSnap view:', error);
        return { success: false };
      }

      // Update views count on the TipSnap
      await supabase.rpc('increment_tipsnap_views', { tipsnap_id: tipSnapId });

      return { success: true };
    } catch (error) {
      console.error('❌ Error in recordView:', error);
      return { success: false };
    }
  }

  /**
   * Get TipSnap by ID
   */
  static async getTipSnapById(
    tipSnapId: string,
    userId?: string
  ): Promise<{ success: boolean; tipsnap?: TipSnap }> {
    try {
      let query = supabase
        .from('tipsnaps')
        .select(`
          *,
          user:profiles(id, username, display_name, avatar_url, plan)
        `)
        .eq('id', tipSnapId)
        .single();

      const { data: tipsnap, error } = await query;

      if (error) {
        console.error('❌ Error fetching TipSnap:', error);
        return { success: false };
      }

      // Check if user liked this TipSnap
      let isLiked = false;
      if (userId) {
        const { data: like } = await supabase
          .from('tipsnaps_likes')
          .select('id')
          .eq('tipsnap_id', tipSnapId)
          .eq('user_id', userId)
          .single();
        
        isLiked = !!like;
      }

      return {
        success: true,
        tipsnap: { ...tipsnap, is_liked: isLiked } as TipSnap
      };
    } catch (error) {
      console.error('❌ Error in getTipSnapById:', error);
      return { success: false };
    }
  }

  /**
   * Import TipSnap from external URL (TikTok, Instagram, YouTube Shorts)
   */
  static async importFromUrl(
    userId: string,
    url: string,
    title: string,
    description?: string,
    client?: SupabaseClient
  ): Promise<{ success: boolean; message: string; tipsnap?: TipSnap }> {
    try {
      console.log('📥 Importing TipSnap from URL:', { userId, url, title });

      const supabaseClient = client || supabase;

      // First check permissions
      console.log('🔍 Checking permissions...');
      const permissionCheck = await this.canCreateTipSnaps(userId, supabaseClient);
      console.log('🔍 Permission check result:', permissionCheck);
      if (!permissionCheck.success) {
        console.log('❌ Permission check failed:', permissionCheck.message);
        return permissionCheck;
      }

      // Detect platform
      console.log('🔍 Detecting platform from URL:', url);
      const platform = this.detectPlatformFromUrl(url);
      console.log('🔍 Detected platform:', platform);
      if (!platform) {
        console.log('❌ Unsupported platform detected');
        return {
          success: false,
          message: 'Unsupported platform. Please use TikTok, Instagram Reels, or YouTube Shorts URLs.'
        };
      }

      // Create TipSnap with embedded social media content (like regular posts)
      console.log('🔍 Creating TipSnap with embedded content...');
      const importData: TipSnapCreateData = {
        title,
        description,
        video_url: url, // Store the original URL for embedding
        source_platform: platform,
        original_source: url,
        aspect_ratio: '9:16' // Assume vertical for these platforms
      };
      console.log('🔍 TipSnap embed data created:', importData);

      console.log('🔍 Calling createTipSnap...');
      const result = await this.createTipSnap(userId, importData, supabaseClient);
      console.log('📥 Import result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error in importFromUrl:', error);
      return {
        success: false,
        message: 'Failed to import video. Please try again.'
      };
    }
  }

  /**
   * Utility: Check if aspect ratio is vertical
   */
  private static isVerticalAspectRatio(aspectRatio: string): boolean {
    const [width, height] = aspectRatio.split(':').map(Number);
    return height > width; // Height should be greater than width for vertical
  }

  /**
   * Utility: Detect platform from URL (only YouTube Shorts, TikTok, and Instagram Reels)
   */
  private static detectPlatformFromUrl(url: string): 'tiktok' | 'instagram' | 'youtube' | null {
    const normalizedUrl = url.toLowerCase();
    
    // Only allow TikTok
    if (normalizedUrl.includes('tiktok.com')) {
      return 'tiktok';
    }
    
    // Only allow Instagram Reels (not regular posts)
    if (normalizedUrl.includes('instagram.com') && normalizedUrl.includes('reel')) {
      return 'instagram';
    }
    
    // Only allow YouTube Shorts (not regular YouTube videos)
    if (normalizedUrl.includes('youtube.com/shorts') || 
        (normalizedUrl.includes('youtu.be') && normalizedUrl.includes('shorts'))) {
      return 'youtube';
    }
    
    return null;
  }
}

export { TipSnapService };
