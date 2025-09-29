import supabase from '../utils/supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

export interface ProfileViewStats {
  totalViews: number;
  uniqueViewsToday: number;
  uniqueViewsThisWeek: number;
  uniqueViewsThisMonth: number;
}

export interface ProfileViewResult {
  success: boolean;
  totalViews: number;
  uniqueViewsToday: number;
}

export class ProfileViewService {
  /**
   * Track a profile view
   */
  static async trackProfileView(
    profileUserId: string,
    viewerUserId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<ProfileViewResult> {
    try {
      const { data, error } = await supabaseClient.rpc('track_profile_view', {
        profile_user_uuid: profileUserId,
        viewer_user_uuid: viewerUserId || null,
        viewer_ip: ipAddress || null,
        viewer_user_agent: userAgent || null
      });

      if (error) {
        console.error('Error tracking profile view:', error);
        throw error;
      }

      return data as ProfileViewResult;
    } catch (error) {
      console.error('Error tracking profile view:', error);
      throw error;
    }
  }

  /**
   * Get profile view statistics
   */
  static async getProfileViewStats(profileUserId: string): Promise<ProfileViewStats> {
    try {
      const { data, error } = await supabaseClient.rpc('get_profile_view_stats', {
        profile_user_uuid: profileUserId
      });

      if (error) {
        console.error('Error getting profile view stats:', error);
        throw error;
      }

      if (!data || (data as any[]).length === 0) {
        return {
          totalViews: 0,
          uniqueViewsToday: 0,
          uniqueViewsThisWeek: 0,
          uniqueViewsThisMonth: 0
        };
      }

      const stats = (data as any[])[0];
      return {
        totalViews: parseInt(stats.total_views) || 0,
        uniqueViewsToday: parseInt(stats.unique_views_today) || 0,
        uniqueViewsThisWeek: parseInt(stats.unique_views_this_week) || 0,
        uniqueViewsThisMonth: parseInt(stats.unique_views_this_month) || 0
      };
    } catch (error) {
      console.error('Error getting profile view stats:', error);
      throw error;
    }
  }

  /**
   * Get profile view summary from the view
   */
  static async getProfileViewSummary(profileUserId: string): Promise<{
    totalViews: number;
    uniqueViewers: number;
    viewsToday: number;
    viewsThisWeek: number;
    viewsThisMonth: number;
  }> {
    try {
      const { data, error } = await supabaseClient
        .from('profile_view_summary')
        .select('*')
        .eq('profile_user_id', profileUserId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error getting profile view summary:', error);
        throw error;
      }

      if (!data) {
        return {
          totalViews: 0,
          uniqueViewers: 0,
          viewsToday: 0,
          viewsThisWeek: 0,
          viewsThisMonth: 0
        };
      }

      return {
        totalViews: (data as any).total_views || 0,
        uniqueViewers: (data as any).unique_viewers || 0,
        viewsToday: (data as any).views_today || 0,
        viewsThisWeek: (data as any).views_this_week || 0,
        viewsThisMonth: (data as any).views_this_month || 0
      };
    } catch (error) {
      console.error('Error getting profile view summary:', error);
      throw error;
    }
  }
}
