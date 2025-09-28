import { supabase, supabaseAdmin } from '../supabase/client';
import { createClient } from '@supabase/supabase-js';

// Type-safe wrapper for Supabase client
const supabaseClient = supabase as any;

export interface TipHighlight {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  duration?: number;
  file_size?: number;
  video_format?: string;
  aspect_ratio?: string;
  resolution?: string;
  file_name?: string;
  original_source?: string;
  source_platform?: string;
  category: string;
  is_pinned: boolean;
  is_private: boolean;
  is_featured: boolean;
  display_order: number;
  expiration_date?: string;
  likes_count: number;
  views_count: number;
  comments_count: number;
  tips_received: number;
  created_at: string;
  updated_at: string;
}

export interface TipHighlightCategory {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  display_order: number;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTipHighlightData {
  title: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  duration?: number;
  file_size?: number;
  video_format?: string;
  aspect_ratio?: string;
  resolution?: string;
  file_name?: string;
  original_source?: string;
  source_platform?: string;
  category?: string;
  is_private?: boolean;
  expiration_date?: string;
}

export interface UpdateTipHighlightData {
  title?: string;
  description?: string;
  category?: string;
  is_pinned?: boolean;
  is_private?: boolean;
  is_featured?: boolean;
  display_order?: number;
  expiration_date?: string;
}

export class TipHighlightsService {
  /**
   * Check if user can create highlights (Pro/Elite/Creator only)
   */
  static async canCreateHighlights(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabaseClient
        .rpc('can_create_tiphighlights', { user_id: userId });

      if (error) throw error;
      return data || false;
    } catch (error) {
      console.error('Error checking highlight creation permission:', error);
      return false;
    }
  }
  /**
   * Fetch comments for a highlight
   */
  static async getHighlightComments(
    highlightId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ success: boolean; comments: any[]; hasMore: boolean }> {
    try {
      const offset = (page - 1) * limit;
      const { data, error } = await supabaseClient
        .from('tiphighlights_comments')
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .eq('highlight_id', highlightId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);
      if (error) throw error;
      return { success: true, comments: data || [], hasMore: (data?.length || 0) === limit };
    } catch (e) {
      console.error('Error fetching highlight comments:', e);
      return { success: false, comments: [], hasMore: false };
    }
  }

  /**
   * Add a comment to a highlight
   */
  static async addHighlightComment(
    highlightId: string,
    userId: string,
    content: string
  ): Promise<{ success: boolean; message: string; comment?: any }> {
    try {
      if (!content || !content.trim()) {
        return { success: false, message: 'Comment cannot be empty' };
      }
      const { data: comment, error } = await supabaseClient
        .from('tiphighlights_comments')
        .insert({
          highlight_id: highlightId,
          user_id: userId,
          content: content.trim()
        })
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .single();
      if (error) throw error;

      // Notify owner
      try {
        const { data: hl } = await supabaseClient
          .from('tiphighlights')
          .select('user_id')
          .eq('id', highlightId)
          .single();
        if (hl && (hl as any).user_id !== userId) {
          await supabaseClient
            .from('notifications')
            .insert({
              user_id: (hl as any).user_id,
              type: 'comment',
              content: 'New comment on your highlight',
              metadata: { highlight_id: highlightId, comment_id: (comment as any).id }
            });
        }
      } catch {}

      return { success: true, message: 'Comment added', comment };
    } catch (e) {
      console.error('Error adding highlight comment:', e);
      return { success: false, message: 'Failed to add comment' };
    }
  }

  /**
   * Toggle like on a TipHighlight
   */
  static async toggleLikeHighlight(
    highlightId: string,
    userId: string
  ): Promise<{ success: boolean; isLiked: boolean; likesCount: number }> {
    try {
      // Check if already liked
      const { data: existingLike } = await supabaseClient
        .from('tiphighlights_likes')
        .select('id')
        .eq('highlight_id', highlightId)
        .eq('user_id', userId)
        .single();

      if (existingLike) {
        // Unlike
        const { error: delErr } = await supabaseClient
          .from('tiphighlights_likes')
          .delete()
          .eq('highlight_id', highlightId)
          .eq('user_id', userId);
        if (delErr) throw delErr;
      } else {
        // Like
        const { error: insErr } = await supabaseClient
          .from('tiphighlights_likes')
          .insert({ highlight_id: highlightId, user_id: userId });
        if (insErr) throw insErr;

        // Notify owner (fire-and-forget)
        try {
          const { data: hl } = await supabaseClient
            .from('tiphighlights')
            .select('user_id, title')
            .eq('id', highlightId)
            .single();
          if (hl && hl.user_id !== userId) {
            await (supabase as any)
              .from('notifications')
              .insert({
                user_id: hl.user_id,
                type: 'like',
                content: 'Someone liked your highlight',
                metadata: { highlight_id: highlightId }
              });
          }
        } catch {}
      }

      // Return current count and state
      const [{ data: likeRow }, { data: h }] = await Promise.all([
        supabase
          .from('tiphighlights_likes')
          .select('id')
          .eq('highlight_id', highlightId)
          .eq('user_id', userId)
          .single(),
        supabase
          .from('tiphighlights')
          .select('likes_count')
          .eq('id', highlightId)
          .single()
      ]);

      return {
        success: true,
        isLiked: !!likeRow,
        likesCount: (h as any)?.likes_count || 0
      };
    } catch (error) {
      console.error('Error toggling highlight like:', error);
      return { success: false, isLiked: false, likesCount: 0 };
    }
  }

  /**
   * Get like status for a highlight for a user
   */
  static async getLikeStatus(
    highlightId: string,
    userId: string
  ): Promise<{ success: boolean; isLiked: boolean; likesCount: number }> {
    try {
      const [{ data: likeRow, error: likeErr }, { data: h, error: hErr }] = await Promise.all([
        supabase
          .from('tiphighlights_likes')
          .select('id')
          .eq('highlight_id', highlightId)
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('tiphighlights')
          .select('likes_count')
          .eq('id', highlightId)
          .single()
      ]);
      if (likeErr || hErr) throw likeErr || hErr;
      return { success: true, isLiked: !!likeRow, likesCount: (h as any)?.likes_count || 0 };
    } catch (e) {
      return { success: false, isLiked: false, likesCount: 0 };
    }
  }
  /**
   * Get user's highlight limit based on tier
   */
  static async getHighlightsLimit(userId: string): Promise<number> {
    try {
      const { data, error } = await supabaseClient
        .rpc('get_tiphighlights_limit', { user_id: userId });

      if (error) throw error;
      return data || 0;
    } catch (error) {
      console.error('Error getting highlights limit:', error);
      return 0;
    }
  }

  /**
   * Get user's current highlight count
   */
  static async getCurrentHighlightsCount(userId: string): Promise<number> {
    try {
      const { count, error } = await supabaseClient
        .from('tiphighlights')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      console.error('Error getting current highlights count:', error);
      return 0;
    }
  }

  /**
   * Create a new highlight
   */
  static async createHighlight(
    userId: string,
    highlightData: CreateTipHighlightData
  ): Promise<{ success: boolean; highlight?: TipHighlight; message: string }> {
    try {
      // Check if user can create highlights
      const canCreate = await this.canCreateHighlights(userId);
      if (!canCreate) {
        return {
          success: false,
          message: 'Only Pro, Elite, and Creator members can create highlights'
        };
      }

      // Check if user has reached their limit
      const currentCount = await this.getCurrentHighlightsCount(userId);
      const limit = await this.getHighlightsLimit(userId);
      
      if (currentCount >= limit) {
        return {
          success: false,
          message: `You've reached your highlight limit of ${limit}. Upgrade your plan for more highlights.`
        };
      }

      // Get next display order
      const { data: lastHighlight } = await supabaseClient
        .from('tiphighlights')
        .select('display_order')
        .eq('user_id', userId)
        .order('display_order', { ascending: false })
        .limit(1);

      const nextOrder = (lastHighlight?.[0]?.display_order || 0) + 1;

      const { data, error } = await supabaseClient
        .from('tiphighlights')
        .insert({
          user_id: userId,
          ...highlightData,
          display_order: nextOrder,
          category: highlightData.category || 'general'
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        highlight: data,
        message: 'Highlight created successfully'
      };
    } catch (error) {
      console.error('Error creating highlight:', error);
      return {
        success: false,
        message: 'Failed to create highlight'
      };
    }
  }

  /**
   * Get user's highlights
   */
  static async getUserHighlights(
    userId: string,
    includePrivate: boolean = false
  ): Promise<{ success: boolean; highlights: TipHighlight[]; message: string }> {
    try {
      let query = supabase
        .from('tiphighlights')
        .select('*')
        .eq('user_id', userId)
        .order('is_pinned', { ascending: false })
        .order('display_order', { ascending: true });

      if (!includePrivate) {
        query = query.eq('is_private', false);
      }

      const { data, error } = await query;

      if (error) throw error;

      return {
        success: true,
        highlights: (data || []).map(h => ({
          ...h,
          description: h.description ?? undefined,
          thumbnail_url: h.thumbnail_url ?? undefined,
          duration: h.duration ?? undefined,
          file_size: h.file_size ?? undefined,
          video_format: h.video_format ?? undefined,
          aspect_ratio: h.aspect_ratio ?? undefined,
          resolution: h.resolution ?? undefined,
          file_name: h.file_name ?? undefined,
          original_source: h.original_source ?? undefined,
          source_platform: h.source_platform ?? undefined,
          expiration_date: h.expiration_date ?? undefined,
          category: h.category ?? '',
          id: h.id ?? '',
          user_id: h.user_id ?? '',
          title: h.title ?? '',
          is_pinned: !!h.is_pinned,
          is_private: !!h.is_private,
          is_featured: !!h.is_featured,
          display_order: h.display_order ?? 0,
          likes_count: h.likes_count ?? 0,
          views_count: h.views_count ?? 0,
          comments_count: h.comments_count ?? 0,
          tips_received: h.tips_received ?? 0,
          created_at: h.created_at ?? '',
          updated_at: h.updated_at ?? '',
          video_url: h.video_url ?? ''
        })),
        message: 'Highlights retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting user highlights:', error);
      return {
        success: false,
        highlights: [],
        message: 'Failed to retrieve highlights'
      };
    }
  }

  /**
   * Get public highlights for a user (for profile visitors)
   */
  static async getPublicHighlights(
    userId: string
  ): Promise<{ success: boolean; highlights: TipHighlight[]; message: string }> {
    try {
      const { data, error } = await supabaseClient
        .from('tiphighlights')
        .select('*')
        .eq('user_id', userId)
        .eq('is_private', false)
        .order('is_pinned', { ascending: false })
        .order('display_order', { ascending: true });

      if (error) throw error;

      return {
        success: true,
        highlights: data || [],
        message: 'Public highlights retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting public highlights:', error);
      return {
        success: false,
        highlights: [],
        message: 'Failed to retrieve public highlights'
      };
    }
  }

  /**
   * Update a highlight
   */
  static async updateHighlight(
    highlightId: string,
    userId: string,
    updateData: UpdateTipHighlightData
  ): Promise<{ success: boolean; highlight?: TipHighlight; message: string }> {
    try {
      const { data, error } = await supabaseClient
        .from('tiphighlights')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', highlightId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        highlight: data,
        message: 'Highlight updated successfully'
      };
    } catch (error) {
      console.error('Error updating highlight:', error);
      return {
        success: false,
        message: 'Failed to update highlight'
      };
    }
  }

  /**
   * Delete a highlight
   */
  static async deleteHighlight(
    highlightId: string,
    userId: string,
    accessToken?: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Use a per-request client with the caller's JWT so auth.uid() is available
      const client = accessToken
        ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string, {
            global: { headers: { Authorization: `Bearer ${accessToken}` } }
          })
        : supabase;

      const { data, error } = await (client.rpc as any)('delete_tiphighlight', {
        highlight_id: highlightId
      });

      if (error) throw error;
      if (!data) {
        return { success: false, message: 'Delete failed or not owner' };
      }

      return {
        success: true,
        message: 'Highlight deleted successfully'
      };
    } catch (error) {
      console.error('Error deleting highlight:', error);
      return {
        success: false,
        message: 'Failed to delete highlight'
      };
    }
  }

  /**
   * Toggle highlight pin status
   */
  static async togglePin(
    highlightId: string,
    userId: string
  ): Promise<{ success: boolean; isPinned: boolean; message: string }> {
    try {
      const { data, error } = await supabaseClient
        .rpc('toggle_tiphighlight_pin', {
          highlight_id: highlightId,
          user_id: userId
        });

      if (error) throw error;

      return {
        success: true,
        isPinned: data,
        message: data ? 'Highlight pinned' : 'Highlight unpinned'
      };
    } catch (error) {
      console.error('Error toggling highlight pin:', error);
      return {
        success: false,
        isPinned: false,
        message: 'Failed to toggle pin status'
      };
    }
  }

  /**
   * Update highlight display order (for drag & drop)
   */
  static async updateDisplayOrder(
    highlightId: string,
    userId: string,
    newOrder: number
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabaseClient
        .rpc('update_tiphighlight_order', {
          highlight_id: highlightId,
          new_order: newOrder
        });

      if (error) throw error;

      return {
        success: true,
        message: 'Display order updated successfully'
      };
    } catch (error) {
      console.error('Error updating display order:', error);
      return {
        success: false,
        message: 'Failed to update display order'
      };
    }
  }

  /**
   * Increment highlight views
   */
  static async incrementViews(
    highlightId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabaseClient
        .rpc('increment_tiphighlight_views', {
          highlight_id: highlightId
        });

      if (error) throw error;

      return {
        success: true,
        message: 'View count updated'
      };
    } catch (error) {
      console.error('Error incrementing views:', error);
      return {
        success: false,
        message: 'Failed to update view count'
      };
    }
  }

  /**
   * Get highlight categories
   */
  static async getCategories(
    userId: string
  ): Promise<{ success: boolean; categories: TipHighlightCategory[]; message: string }> {
    try {
      const { data, error } = await supabaseClient
        .from('tiphighlights_categories')
        .select('*')
        .eq('user_id', userId)
        .order('display_order', { ascending: true });

      if (error) throw error;

      return {
        success: true,
        categories: data || [],
        message: 'Categories retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting categories:', error);
      return {
        success: false,
        categories: [],
        message: 'Failed to retrieve categories'
      };
    }
  }

  /**
   * Create a new category
   */
  static async createCategory(
    userId: string,
    name: string,
    description?: string
  ): Promise<{ success: boolean; category?: TipHighlightCategory; message: string }> {
    try {
      // Check if user can create highlights (same permission)
      const canCreate = await this.canCreateHighlights(userId);
      if (!canCreate) {
        return {
          success: false,
          message: 'Only Pro, Elite, and Creator members can create categories'
        };
      }

      const { data, error } = await supabaseClient
        .from('tiphighlights_categories')
        .insert({
          user_id: userId,
          name,
          description
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        category: data,
        message: 'Category created successfully'
      };
    } catch (error) {
      console.error('Error creating category:', error);
      return {
        success: false,
        message: 'Failed to create category'
      };
    }
  }

  /**
   * Delete a category
   */
  static async deleteCategory(
    categoryId: string,
    userId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Check if category has highlights
      const { count, error: countError } = await supabaseClient
        .from('tiphighlights')
        .select('*', { count: 'exact', head: true })
        .eq('category', categoryId)
        .eq('user_id', userId);

      if (countError) throw countError;

      if (count && count > 0) {
        return {
          success: false,
          message: 'Cannot delete category with existing highlights. Move or delete highlights first.'
        };
      }

      const { error } = await supabaseClient
        .from('tiphighlights_categories')
        .delete()
        .eq('id', categoryId)
        .eq('user_id', userId);

      if (error) throw error;

      return {
        success: true,
        message: 'Category deleted successfully'
      };
    } catch (error) {
      console.error('Error deleting category:', error);
      return {
        success: false,
        message: 'Failed to delete category'
      };
    }
  }

  /**
   * Get highlight analytics
   */
  static async getHighlightAnalytics(
    userId: string
  ): Promise<{
    success: boolean;
    analytics?: {
      totalHighlights: number;
      totalViews: number;
      totalLikes: number;
      totalComments: number;
      totalTips: number;
      highlightsByCategory: Array<{ category: string; count: number }>;
      topPerformingHighlights: TipHighlight[];
    };
    message: string;
  }> {
    try {
      // Get basic stats
      const { data: highlights, error: highlightsError } = await supabaseClient
        .from('tiphighlights')
        .select('*')
        .eq('user_id', userId);

      if (highlightsError) throw highlightsError;

      const totalHighlights = highlights?.length || 0;
      const totalViews = highlights?.reduce((sum, h) => sum + h.views_count, 0) || 0;
      const totalLikes = highlights?.reduce((sum, h) => sum + h.likes_count, 0) || 0;
      const totalComments = highlights?.reduce((sum, h) => sum + h.comments_count, 0) || 0;
      const totalTips = highlights?.reduce((sum, h) => sum + h.tips_received, 0) || 0;

      // Get highlights by category
      const highlightsByCategory = highlights?.reduce((acc, h) => {
        const existing = acc.find(item => item.category === h.category);
        if (existing) {
          existing.count++;
        } else {
          acc.push({ category: h.category, count: 1 });
        }
        return acc;
      }, [] as Array<{ category: string; count: number }>) || [];

      // Get top performing highlights (by views + likes + comments + tips)
      const topPerformingHighlights = highlights
        ?.map(h => ({
          ...h,
          engagement_score: h.views_count + h.likes_count + h.comments_count + h.tips_received
        }))
        .sort((a, b) => b.engagement_score - a.engagement_score)
        .slice(0, 5) || [];

      return {
        success: true,
        analytics: {
          totalHighlights,
          totalViews,
          totalLikes,
          totalComments,
          totalTips,
          highlightsByCategory,
          topPerformingHighlights
        },
        message: 'Analytics retrieved successfully'
      };
    } catch (error) {
      console.error('Error getting highlight analytics:', error);
      return {
        success: false,
        message: 'Failed to retrieve analytics'
      };
    }
  }
}
