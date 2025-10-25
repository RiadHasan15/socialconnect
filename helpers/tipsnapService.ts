import supabase from '../utils/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';

// Type-safe wrapper for Supabase client
const supabaseClient = supabase as any;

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
  tips_received?: number;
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
      const userPlan = (profile as any).plan?.toLowerCase();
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

      const { data: tipsnap, error } = await (supabaseClient
        .from('tipsnaps') as any)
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
        ...(tipsnap as any),
        is_liked: Array.isArray((tipsnap as any).is_liked) ? (tipsnap as any).is_liked.length > 0 : false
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
          likesCount: (tipsnap as any)?.likes_count || 0
        };
      } else {
        // Like
        const { error } = await (supabaseClient
          .from('tipsnaps_likes') as any)
          .insert({
            tipsnap_id: tipSnapId,
            user_id: userId
          });

        if (error) {
          console.error('❌ Error liking TipSnap:', error);
          return { success: false, isLiked: false, likesCount: 0 };
        }

        // Create like notification for TipSnap owner (fire-and-forget)
        try {
          const { data: tipsnapOwner } = await supabase
            .from('tipsnaps')
            .select('user_id, title')
            .eq('id', tipSnapId)
            .single();
          if (tipsnapOwner && (tipsnapOwner as any).user_id !== userId) {
            await (supabaseClient
              .from('notifications') as any)
              .insert({
                user_id: (tipsnapOwner as any).user_id,
                type: 'like',
                content: 'Someone liked your TipSnap',
                metadata: { tipsnap_id: tipSnapId }
              });
          }
        } catch (notifyErr) {
          console.warn('⚠️ Like notification failed (non-blocking):', notifyErr);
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
          likesCount: (tipsnap as any)?.likes_count || 0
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
      const { error } = await (supabaseClient
        .from('tipsnaps_views') as any)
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
      await supabaseClient.rpc('increment_tipsnap_views', { tipsnap_id: tipSnapId });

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
        tipsnap: { ...(tipsnap as any), is_liked: isLiked } as TipSnap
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
   * Get comments for a TipSnap
   */
  static async getComments(
    tipSnapId: string,
    page: number = 1,
    limit: number = 20,
    parentCommentId?: string,
    userId?: string
  ): Promise<{ success: boolean; comments: TipSnapComment[]; hasMore: boolean }> {
    try {
      console.log('💬 Fetching TipSnap comments:', { tipSnapId, page, limit, parentCommentId });
      
      const offset = (page - 1) * limit;
      
      let query = supabase
        .from('tipsnaps_comments')
        .select(`
          *,
          user:profiles(username, display_name, avatar_url),
          is_liked:tipsnaps_comment_likes(user_id)
        `)
        .eq('tipsnap_id', tipSnapId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      // Filter by parent comment for replies
      if (parentCommentId) {
        query = query.eq('parent_comment_id', parentCommentId);
      } else {
        // Only get top-level comments (no parent)
        query = query.is('parent_comment_id', null);
      }

      // If user is provided, include their liked status
      if (userId) {
        query = query.eq('tipsnaps_comment_likes.user_id', userId);
      }

      const { data: comments, error } = await query;

      if (error) {
        console.error('❌ Error fetching TipSnap comments:', error);
        return { success: false, comments: [], hasMore: false };
      }

      // Process the data to include like status
      const processedComments = comments?.map(comment => ({
        ...(comment as any),
        is_liked: Array.isArray((comment as any).is_liked) ? (comment as any).is_liked.length > 0 : false
      })) || [];

      // Check if there are more comments
      const hasMore = comments?.length === limit;

      console.log('✅ TipSnap comments fetched:', { count: processedComments.length, hasMore });
      return {
        success: true,
        comments: processedComments,
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getComments:', error);
      return { success: false, comments: [], hasMore: false };
    }
  }

  /**
   * Create a comment on a TipSnap
   */
  static async createComment(
    tipSnapId: string,
    userId: string,
    content: string,
    parentCommentId?: string
  ): Promise<{ success: boolean; message: string; comment?: TipSnapComment }> {
    try {
      console.log('💬 Creating TipSnap comment:', { tipSnapId, userId, content: content.substring(0, 50) });

      // Validate content
      if (!content.trim()) {
        return {
          success: false,
          message: 'Comment cannot be empty'
        };
      }

      if (content.length > 1000) {
        return {
          success: false,
          message: 'Comment too long (max 1000 characters)'
        };
      }

      // First verify the TipSnap exists and is accessible
      const { data: tipsnap, error: tipsnapError } = await supabase
        .from('tipsnaps')
        .select('id, is_private, user_id')
        .eq('id', tipSnapId)
        .single();

      if (tipsnapError || !tipsnap) {
        return {
          success: false,
          message: 'TipSnap not found'
        };
      }

      // Check if it's a private TipSnap (only creator can comment)
      if ((tipsnap as any).is_private && (tipsnap as any).user_id !== userId) {
        return {
          success: false,
          message: 'Cannot comment on private TipSnap'
        };
      }

      // If replying to a comment, verify parent comment exists
      if (parentCommentId) {
        const { data: parentComment, error: parentError } = await supabase
          .from('tipsnaps_comments')
          .select('id, tipsnap_id')
          .eq('id', parentCommentId)
          .eq('tipsnap_id', tipSnapId)
          .single();

        if (parentError || !parentComment) {
          return {
            success: false,
            message: 'Parent comment not found'
          };
        }
      }

      // Create the comment
      const { data: comment, error: commentError } = await (supabaseClient
        .from('tipsnaps_comments') as any)
        .insert({
          tipsnap_id: tipSnapId,
          user_id: userId,
          content: content.trim(),
          parent_comment_id: parentCommentId || null
        })
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .single();

      if (commentError) {
        console.error('❌ Error creating TipSnap comment:', commentError);
        return {
          success: false,
          message: 'Failed to create comment'
        };
      }

      // Update comments count on TipSnap
      await supabaseClient.rpc('increment_tipsnap_comments', { tipsnap_id: tipSnapId });

      // Create comment notification for TipSnap owner (fire-and-forget)
      // Run notification creation in parallel without blocking the response
      const notificationPromise = (async () => {
        try {
          if ((tipsnap as any).user_id !== userId) {
            await (supabaseClient
              .from('notifications') as any)
              .insert({
                user_id: (tipsnap as any).user_id,
                type: 'comment',
                content: 'New comment on your TipSnap',
                metadata: { tipsnap_id: tipSnapId, comment_id: (comment as any).id }
              });
          }
        } catch (notifyErr) {
          console.warn('⚠️ Comment notification failed (non-blocking):', notifyErr);
        }
      })();

      // Don't wait for notification to complete - fire and forget

      console.log('✅ TipSnap comment created:', comment.id);
      return {
        success: true,
        message: 'Comment created successfully',
        comment: comment as TipSnapComment
      };
    } catch (error) {
      console.error('❌ Error in createComment:', error);
      return {
        success: false,
        message: 'An unexpected error occurred while creating your comment'
      };
    }
  }

  /**
   * Update a comment
   */
  static async updateComment(
    commentId: string,
    userId: string,
    content: string
  ): Promise<{ success: boolean; message: string; comment?: TipSnapComment }> {
    try {
      console.log('💬 Updating TipSnap comment:', { commentId, userId });

      // Validate content
      if (!content.trim()) {
        return {
          success: false,
          message: 'Comment cannot be empty'
        };
      }

      if (content.length > 1000) {
        return {
          success: false,
          message: 'Comment too long (max 1000 characters)'
        };
      }

      const { data: comment, error: commentError } = await (supabaseClient
        .from('tipsnaps_comments') as any)
        .update({
          content: content.trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', commentId)
        .eq('user_id', userId) // Ensure user can only edit their own comments
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .single();

      if (commentError) {
        if (commentError.code === 'PGRST116') {
          return {
            success: false,
            message: 'Comment not found or not authorized to edit'
          };
        }
        console.error('❌ Error updating TipSnap comment:', commentError);
        return {
          success: false,
          message: 'Failed to update comment'
        };
      }

      console.log('✅ TipSnap comment updated:', commentId);
      return {
        success: true,
        message: 'Comment updated successfully',
        comment: comment as TipSnapComment
      };
    } catch (error) {
      console.error('❌ Error in updateComment:', error);
      return {
        success: false,
        message: 'An unexpected error occurred while updating your comment'
      };
    }
  }

  /**
   * Delete a comment
   */
  static async deleteComment(
    commentId: string,
    userId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      console.log('💬 Deleting TipSnap comment:', { commentId, userId });

      // First get the comment to verify ownership and get tipsnap_id
      const { data: comment, error: fetchError } = await supabase
        .from('tipsnaps_comments')
        .select('id, tipsnap_id, user_id')
        .eq('id', commentId)
        .single();

      if (fetchError || !comment) {
        return {
          success: false,
          message: 'Comment not found'
        };
      }

      if ((comment as any).user_id !== userId) {
        return {
          success: false,
          message: 'Not authorized to delete this comment'
        };
      }

      // Delete the comment
      const { error: deleteError } = await supabase
        .from('tipsnaps_comments')
        .delete()
        .eq('id', commentId);

      if (deleteError) {
        console.error('❌ Error deleting TipSnap comment:', deleteError);
        return {
          success: false,
          message: 'Failed to delete comment'
        };
      }

      // Update comments count on TipSnap
      await supabaseClient.rpc('decrement_tipsnap_comments', { tipsnap_id: (comment as any).tipsnap_id });

      console.log('✅ TipSnap comment deleted:', commentId);
      return {
        success: true,
        message: 'Comment deleted successfully'
      };
    } catch (error) {
      console.error('❌ Error in deleteComment:', error);
      return {
        success: false,
        message: 'An unexpected error occurred while deleting your comment'
      };
    }
  }

  /**
   * Toggle like on a TipSnap comment
   */
  static async toggleCommentLike(
    commentId: string,
    userId: string
  ): Promise<{ success: boolean; isLiked: boolean; likesCount: number }> {
    try {
      console.log('❤️ Toggling TipSnap comment like:', { commentId, userId });

      // Check if already liked
      const { data: existingLike } = await supabase
        .from('tipsnaps_comment_likes')
        .select('id')
        .eq('comment_id', commentId)
        .eq('user_id', userId)
        .single();

      if (existingLike) {
        // Unlike
        const { error } = await supabase
          .from('tipsnaps_comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', userId);

        if (error) {
          console.error('❌ Error unliking TipSnap comment:', error);
          return { success: false, isLiked: false, likesCount: 0 };
        }

        // Get updated likes count
        const { data: comment } = await supabase
          .from('tipsnaps_comments')
          .select('likes_count')
          .eq('id', commentId)
          .single();

        return {
          success: true,
          isLiked: false,
          likesCount: (comment as any)?.likes_count || 0
        };
      } else {
        // Like
        const { error } = await (supabaseClient
          .from('tipsnaps_comment_likes') as any)
          .insert({
            comment_id: commentId,
            user_id: userId
          });

        if (error) {
          console.error('❌ Error liking TipSnap comment:', error);
          return { success: false, isLiked: false, likesCount: 0 };
        }

        // Get updated likes count
        const { data: comment } = await supabase
          .from('tipsnaps_comments')
          .select('likes_count')
          .eq('id', commentId)
          .single();

        return {
          success: true,
          isLiked: true,
          likesCount: (comment as any)?.likes_count || 0
        };
      }
    } catch (error) {
      console.error('❌ Error in toggleCommentLike:', error);
      return { success: false, isLiked: false, likesCount: 0 };
    }
  }

  /**
   * Send a tip to a TipSnap creator
   */
  static async sendTip(
    tipSnapId: string,
    userId: string,
    amount: number,
    message?: string
  ): Promise<{ success: boolean; message: string; tip?: any }> {
    try {
      console.log('💰 Sending TipSnap tip:', { tipSnapId, userId, amount });

      // Validate amount
      if (amount <= 0 || amount > 1000) {
        return {
          success: false,
          message: 'Tip amount must be between £1 and £1000'
        };
      }

      // Get TipSnap and verify it exists
      const { data: tipsnap, error: tipsnapError } = await supabase
        .from('tipsnaps')
        .select('id, user_id, title')
        .eq('id', tipSnapId)
        .single();

      if (tipsnapError || !tipsnap) {
        return {
          success: false,
          message: 'TipSnap not found'
        };
      }

      // Don't allow tipping yourself
      if ((tipsnap as any).user_id === userId) {
        return {
          success: false,
          message: 'You cannot tip your own TipSnap'
        };
      }

      // Check user's coin balance
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('coin_balance')
        .eq('id', userId)
        .single();

      if (profileError || !profile) {
        return {
          success: false,
          message: 'User profile not found'
        };
      }

      if ((profile as any).coin_balance < amount) {
        return {
          success: false,
          message: 'Insufficient coin balance'
        };
      }

      // Create tip record
      const { data: tip, error: tipError } = await (supabaseClient
        .from('tipsnaps_tips') as any)
        .insert({
          tipsnap_id: tipSnapId,
          sender_id: userId,
          recipient_id: (tipsnap as any).user_id,
          amount,
          message: message?.trim() || null
        })
        .select(`
          *,
          sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url)
        `)
        .single();

      if (tipError) {
        console.error('❌ Error creating tip:', tipError);
        return {
          success: false,
          message: 'Failed to send tip'
        };
      }

      // Update sender's coin balance
      const { error: senderUpdateError } = await (supabaseClient
        .from('profiles') as any)
        .update({ coin_balance: (profile as any).coin_balance - amount })
        .eq('id', userId);

      if (senderUpdateError) {
        console.error('❌ Error updating sender balance:', senderUpdateError);
        return {
          success: false,
          message: 'Failed to update coin balance'
        };
      }

      // Update recipient's coin balance
      const { data: recipientProfile, error: recipientError } = await supabaseClient
        .from('profiles')
        .select('coin_balance')
        .eq('id', (tipsnap as any).user_id)
        .single();

      if (recipientError || !recipientProfile) {
        console.error('❌ Error fetching recipient profile:', recipientError);
        return {
          success: false,
          message: 'Failed to update recipient balance'
        };
      }

      const { error: recipientUpdateError } = await (supabaseClient
        .from('profiles') as any)
        .update({ coin_balance: (recipientProfile as any).coin_balance + amount })
        .eq('id', (tipsnap as any).user_id);

      if (recipientUpdateError) {
        console.error('❌ Error updating recipient balance:', recipientUpdateError);
        return {
          success: false,
          message: 'Failed to update recipient balance'
        };
      }

      // Update TipSnap tips count
      await supabaseClient.rpc('increment_tipsnap_tips', { tipsnap_id: tipSnapId });

      // Create transaction record
      const { error: transactionError } = await (supabaseClient
        .from('transactions') as any)
        .insert({
          sender_id: userId,
          recipient_id: (tipsnap as any).user_id,
          amount,
          type: 'tip',
          metadata: {
            tipsnap_id: tipSnapId,
            tipsnap_title: (tipsnap as any).title,
            message: message?.trim()
          }
        });

      if (transactionError) {
        console.error('❌ Error creating transaction record:', transactionError);
        // Don't fail the request for this, just log it
      }

      // Create notification for recipient
      const { error: notificationError } = await (supabaseClient
        .from('notifications') as any)
        .insert({
          user_id: (tipsnap as any).user_id,
          type: 'tip',
          content: `You received a £${amount} tip on your TipSnap "${(tipsnap as any).title}"`,
          metadata: {
            tipsnap_id: tipSnapId,
            tip_id: (tip as any).id,
            sender_id: userId,
            amount
          }
        });

      if (notificationError) {
        console.error('❌ Error creating notification:', notificationError);
        // Don't fail the request for this, just log it
      }

      console.log('✅ TipSnap tip sent successfully:', tip.id);
      return {
        success: true,
        message: 'Tip sent successfully!',
        tip
      };
    } catch (error) {
      console.error('❌ Error in sendTip:', error);
      return {
        success: false,
        message: 'An unexpected error occurred while sending the tip'
      };
    }
  }

  /**
   * Get tips for a TipSnap
   */
  static async getTipSnapTips(
    tipSnapId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ success: boolean; tips: any[]; hasMore: boolean }> {
    try {
      console.log('💰 Fetching TipSnap tips:', { tipSnapId, page, limit });
      
      const offset = (page - 1) * limit;
      
      const { data: tips, error } = await supabase
        .from('tipsnaps_tips')
        .select(`
          *,
          sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url)
        `)
        .eq('tipsnap_id', tipSnapId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('❌ Error fetching TipSnap tips:', error);
        return { success: false, tips: [], hasMore: false };
      }

      // Check if there are more tips
      const hasMore = tips?.length === limit;

      console.log('✅ TipSnap tips fetched:', { count: tips?.length || 0, hasMore });
      return {
        success: true,
        tips: tips || [],
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getTipSnapTips:', error);
      return { success: false, tips: [], hasMore: false };
    }
  }

  /**
   * Get user's tip history
   */
  static async getUserTipHistory(
    userId: string,
    type: 'sent' | 'received' | 'all' = 'all',
    page: number = 1,
    limit: number = 20
  ): Promise<{ success: boolean; tips: any[]; hasMore: boolean }> {
    try {
      console.log('💰 Fetching user tip history:', { userId, type, page, limit });
      
      const offset = (page - 1) * limit;
      
      let query = supabase
        .from('tipsnaps_tips')
        .select(`
          *,
          tipsnap:tipsnaps(id, title, thumbnail_url),
          sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url),
          recipient:profiles!tipsnaps_tips_recipient_id_fkey(username, display_name, avatar_url)
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (type === 'sent') {
        query = query.eq('sender_id', userId);
      } else if (type === 'received') {
        query = query.eq('recipient_id', userId);
      } else {
        query = query.or(`sender_id.eq.${userId},recipient_id.eq.${userId}`);
      }

      const { data: tips, error } = await query;

      if (error) {
        console.error('❌ Error fetching tip history:', error);
        return { success: false, tips: [], hasMore: false };
      }

      // Check if there are more tips
      const hasMore = tips?.length === limit;

      console.log('✅ User tip history fetched:', { count: tips?.length || 0, hasMore });
      return {
        success: true,
        tips: tips || [],
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getUserTipHistory:', error);
      return { success: false, tips: [], hasMore: false };
    }
  }

  /**
   * Get tip statistics for a TipSnap
   */
  static async getTipSnapStats(
    tipSnapId: string
  ): Promise<{ success: boolean; stats?: any }> {
    try {
      console.log('📊 Fetching TipSnap tip stats:', { tipSnapId });

      const { data: stats, error } = await supabase
        .from('tipsnaps_tips_analytics')
        .select('*')
        .eq('tipsnap_id', tipSnapId)
        .single();

      if (error) {
        console.error('❌ Error fetching TipSnap stats:', error);
        return { success: false };
      }

      console.log('✅ TipSnap stats fetched:', stats);
      return {
        success: true,
        stats
      };
    } catch (error) {
      console.error('❌ Error in getTipSnapStats:', error);
      return { success: false };
    }
  }

  /**
   * Get prioritized TipSnaps feed
   */
  static async getPrioritizedFeed(
    page: number = 1,
    limit: number = 20
  ): Promise<{ success: boolean; tipSnaps: any[]; hasMore: boolean }> {
    try {
      console.log('🎯 Fetching prioritized TipSnaps feed:', { page, limit });

      const offset = (page - 1) * limit;

      // Try the RPC function first
      try {
        const { data: tipSnaps, error } = await (supabaseClient as any)
          .rpc('get_prioritized_tipsnaps_feed', {
            user_id: null, // Global feed
            page_limit: limit,
            page_offset: offset
          });

        if (!error && tipSnaps) {
          const hasMore = tipSnaps?.length === limit;
          console.log('✅ Prioritized feed fetched via RPC:', { count: tipSnaps?.length || 0, hasMore });
          return {
            success: true,
            tipSnaps: tipSnaps || [],
            hasMore
          };
        }
      } catch (rpcError) {
        console.warn('⚠️ RPC function failed, falling back to direct query:', rpcError);
      }

      // Fallback: Direct query approach
      console.log('🔄 Using fallback direct query approach...');
      
      const { data: tipSnaps, error } = await supabaseClient
        .from('tipsnaps')
        .select(`
          *,
          profiles!inner(
            id,
            username,
            display_name,
            avatar_url,
            plan
          )
        `)
        .eq('is_private', false)
        .order('views_count', { ascending: false })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('❌ Error fetching prioritized feed (fallback):', error);
        return { success: false, tipSnaps: [], hasMore: false };
      }

      // Transform data to match expected format
      const formattedTipSnaps = tipSnaps?.map(tipsnap => ({
        ...tipsnap,
        user: tipsnap.profiles,
        is_liked: false // Would need separate query to check likes
      })) || [];

      const hasMore = formattedTipSnaps.length === limit;

      console.log('✅ Prioritized feed fetched (fallback):', { count: formattedTipSnaps.length, hasMore });
      return {
        success: true,
        tipSnaps: formattedTipSnaps,
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getPrioritizedFeed:', error);
      return { success: false, tipSnaps: [], hasMore: false };
    }
  }

  /**
   * Get personalized TipSnaps feed for a user
   */
  static async getPersonalizedFeed(
    userId: string,
    page: number = 1,
    limit: number = 20,
    includeFollowing: boolean = true,
    includeDiscovered: boolean = true
  ): Promise<{ success: boolean; tipSnaps: any[]; hasMore: boolean }> {
    try {
      console.log('🎯 Fetching personalized TipSnaps feed:', { 
        userId, page, limit, includeFollowing, includeDiscovered 
      });

      const offset = (page - 1) * limit;

      // Try the RPC function first
      try {
        const { data: tipSnaps, error } = await (supabaseClient as any)
          .rpc('get_personalized_tipsnaps_feed', {
            user_id: userId,
            page_limit: limit,
            page_offset: offset,
            include_following: includeFollowing,
            include_discovered: includeDiscovered
          });

        if (!error && tipSnaps) {
          const hasMore = tipSnaps?.length === limit;
          console.log('✅ Personalized feed fetched via RPC:', { count: tipSnaps?.length || 0, hasMore });
          return {
            success: true,
            tipSnaps: tipSnaps || [],
            hasMore
          };
        }
      } catch (rpcError) {
        console.warn('⚠️ RPC function failed, falling back to direct query:', rpcError);
      }

      // Fallback: Direct query approach
      console.log('🔄 Using fallback direct query approach...');
      
      let query = supabaseClient
        .from('tipsnaps')
        .select(`
          *,
          profiles!inner(
            id,
            username,
            display_name,
            avatar_url,
            plan
          )
        `)
        .eq('is_private', false)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      const { data: tipSnaps, error } = await query;

      if (error) {
        console.error('❌ Error fetching personalized feed (fallback):', error);
        return { success: false, tipSnaps: [], hasMore: false };
      }

      // Transform data to match expected format
      const formattedTipSnaps = tipSnaps?.map(tipsnap => ({
        ...tipsnap,
        user: tipsnap.profiles,
        is_liked: false // Would need separate query to check likes
      })) || [];

      const hasMore = formattedTipSnaps.length === limit;

      console.log('✅ Personalized feed fetched (fallback):', { count: formattedTipSnaps.length, hasMore });
      return {
        success: true,
        tipSnaps: formattedTipSnaps,
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getPersonalizedFeed:', error);
      return { success: false, tipSnaps: [], hasMore: false };
    }
  }

  /**
   * Get trending TipSnaps
   */
  static async getTrendingTipSnaps(
    page: number = 1,
    limit: number = 20,
    timeWindowHours: number = 24
  ): Promise<{ success: boolean; tipSnaps: any[]; hasMore: boolean }> {
    try {
      console.log('🔥 Fetching trending TipSnaps:', { page, limit, timeWindowHours });

      const offset = (page - 1) * limit;

      // Try the RPC function first
      try {
        const { data: tipSnaps, error } = await (supabaseClient as any)
          .rpc('get_trending_tipsnaps', {
            page_limit: limit,
            page_offset: offset,
            time_window_hours: timeWindowHours
          });

        if (!error && tipSnaps) {
          const hasMore = tipSnaps?.length === limit;
          console.log('✅ Trending TipSnaps fetched via RPC:', { count: tipSnaps?.length || 0, hasMore });
          return {
            success: true,
            tipSnaps: tipSnaps || [],
            hasMore
          };
        }
      } catch (rpcError) {
        console.warn('⚠️ RPC function failed, falling back to direct query:', rpcError);
      }

      // Fallback: Direct query approach
      console.log('🔄 Using fallback direct query approach...');
      
      // Calculate the time window
      const timeWindow = new Date();
      timeWindow.setHours(timeWindow.getHours() - timeWindowHours);
      
      const { data: tipSnaps, error } = await supabaseClient
        .from('tipsnaps')
        .select(`
          *,
          profiles!inner(
            id,
            username,
            display_name,
            avatar_url,
            plan
          )
        `)
        .eq('is_private', false)
        .gte('created_at', timeWindow.toISOString())
        .order('likes_count', { ascending: false })
        .order('views_count', { ascending: false })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('❌ Error fetching trending TipSnaps (fallback):', error);
        return { success: false, tipSnaps: [], hasMore: false };
      }

      // Transform data to match expected format
      const formattedTipSnaps = tipSnaps?.map(tipsnap => ({
        ...tipsnap,
        user: tipsnap.profiles,
        is_liked: false // Would need separate query to check likes
      })) || [];

      const hasMore = formattedTipSnaps.length === limit;

      console.log('✅ Trending TipSnaps fetched (fallback):', { count: formattedTipSnaps.length, hasMore });
      return {
        success: true,
        tipSnaps: formattedTipSnaps,
        hasMore
      };
    } catch (error) {
      console.error('❌ Error in getTrendingTipSnaps:', error);
      return { success: false, tipSnaps: [], hasMore: false };
    }
  }

  /**
   * Get creator feed analytics
   */
  static async getCreatorFeedAnalytics(
    creatorId: string,
    timePeriodDays: number = 7
  ): Promise<{ success: boolean; analytics?: any }> {
    try {
      console.log('📊 Fetching creator feed analytics:', { creatorId, timePeriodDays });

      const { data: analytics, error } = await (supabaseClient as any)
        .rpc('get_creator_feed_analytics', {
          creator_id: creatorId,
          time_period_days: timePeriodDays
        });

      if (error) {
        console.error('❌ Error fetching creator analytics:', error);
        return { success: false };
      }

      console.log('✅ Creator analytics fetched:', analytics);
      return {
        success: true,
        analytics: analytics?.[0] || null
      };
    } catch (error) {
      console.error('❌ Error in getCreatorFeedAnalytics:', error);
      return { success: false };
    }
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
