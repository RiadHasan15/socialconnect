/**
 * View Tracking Service
 * Handles profile views and photo views tracking
 * Created: January 3, 2025
 */

import supabase from '../utils/supabase/client';

export interface ViewStats {
  totalViews: number;
  uniqueViewsToday: number;
  uniqueViewsThisWeek: number;
  uniqueViewsThisMonth: number;
}

export interface ProfileViewStats extends ViewStats {
  profileUserId: string;
}

export interface PhotoViewStats extends ViewStats {
  photoUrl: string;
  photoOwnerId: string;
}

export class ViewTrackingService {
  /**
   * Track a profile view
   */
  static async trackProfileView(
    profileUserId: string,
    viewerUserId?: string
  ): Promise<{ success: boolean; stats?: ProfileViewStats }> {
    try {
      // Get client IP and user agent (if available)
      const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent : null;
      
      const { data, error } = await (supabase as any)
        .rpc('track_profile_view', {
          profile_user_uuid: profileUserId,
          viewer_user_uuid: viewerUserId || null,
          viewer_ip: null, // We'll let the database handle IP tracking
          viewer_user_agent: userAgent
        } as any);

      if (error) {
        console.error('Error tracking profile view:', error);
        return { success: false };
      }

      return {
        success: true,
        stats: {
          profileUserId,
          totalViews: data?.total_views || 0,
          uniqueViewsToday: data?.unique_views_today || 0,
          uniqueViewsThisWeek: 0, // Will be fetched separately
          uniqueViewsThisMonth: 0 // Will be fetched separately
        }
      };
    } catch (error) {
      console.error('Error in trackProfileView:', error);
      return { success: false };
    }
  }

  /**
   * Track a photo view
   */
  static async trackPhotoView(
    photoUrl: string,
    photoOwnerId: string,
    viewerUserId?: string
  ): Promise<{ success: boolean; stats?: PhotoViewStats }> {
    try {
      // Get client IP and user agent (if available)
      const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent : null;
      
      const { data, error } = await (supabase as any)
        .rpc('track_photo_view', {
          photo_url_param: photoUrl,
          photo_owner_uuid: photoOwnerId,
          viewer_user_uuid: viewerUserId || null,
          viewer_ip: null, // We'll let the database handle IP tracking
          viewer_user_agent: userAgent
        } as any);

      if (error) {
        console.error('Error tracking photo view:', error);
        return { success: false };
      }

      return {
        success: true,
        stats: {
          photoUrl,
          photoOwnerId,
          totalViews: data?.total_views || 0,
          uniqueViewsToday: data?.unique_views_today || 0,
          uniqueViewsThisWeek: 0, // Will be fetched separately
          uniqueViewsThisMonth: 0 // Will be fetched separately
        }
      };
    } catch (error) {
      console.error('Error in trackPhotoView:', error);
      return { success: false };
    }
  }

  /**
   * Get profile view statistics
   */
  static async getProfileViewStats(profileUserId: string): Promise<ProfileViewStats | null> {
    try {
      const { data, error } = await (supabase as any)
        .rpc('get_profile_view_stats', {
          profile_user_uuid: profileUserId
        } as any);

      if (error) {
        console.error('Error fetching profile view stats:', error);
        return null;
      }

      if (!data || data.length === 0) {
        return {
          profileUserId,
          totalViews: 0,
          uniqueViewsToday: 0,
          uniqueViewsThisWeek: 0,
          uniqueViewsThisMonth: 0
        };
      }

      const stats = data[0];
      return {
        profileUserId,
        totalViews: stats.total_views || 0,
        uniqueViewsToday: stats.unique_views_today || 0,
        uniqueViewsThisWeek: stats.unique_views_this_week || 0,
        uniqueViewsThisMonth: stats.unique_views_this_month || 0
      };
    } catch (error) {
      console.error('Error in getProfileViewStats:', error);
      return null;
    }
  }

  /**
   * Get photo view statistics
   */
  static async getPhotoViewStats(photoUrl: string): Promise<PhotoViewStats | null> {
    try {
      const { data, error } = await (supabase as any)
        .rpc('get_photo_view_stats', {
          photo_url_param: photoUrl
        } as any);

      if (error) {
        console.error('Error fetching photo view stats:', error);
        return null;
      }

      if (!data || data.length === 0) {
        return {
          photoUrl,
          photoOwnerId: '', // Will be set by caller
          totalViews: 0,
          uniqueViewsToday: 0,
          uniqueViewsThisWeek: 0,
          uniqueViewsThisMonth: 0
        };
      }

      const stats = data[0];
      return {
        photoUrl,
        photoOwnerId: '', // Will be set by caller
        totalViews: stats.total_views || 0,
        uniqueViewsToday: stats.unique_views_today || 0,
        uniqueViewsThisWeek: stats.unique_views_this_week || 0,
        uniqueViewsThisMonth: stats.unique_views_this_month || 0
      };
    } catch (error) {
      console.error('Error in getPhotoViewStats:', error);
      return null;
    }
  }

  /**
   * Get profile view summary from view
   */
  static async getProfileViewSummary(profileUserId: string): Promise<ProfileViewStats | null> {
    try {
      const { data, error } = await supabase
        .from('profile_view_summary')
        .select('*')
        .eq('profile_user_id', profileUserId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No data found, return zero stats
          return {
            profileUserId,
            totalViews: 0,
            uniqueViewsToday: 0,
            uniqueViewsThisWeek: 0,
            uniqueViewsThisMonth: 0
          };
        }
        console.error('Error fetching profile view summary:', error);
        return null;
      }

      return {
        profileUserId,
        totalViews: (data as any).total_views || 0,
        uniqueViewsToday: (data as any).views_today || 0,
        uniqueViewsThisWeek: (data as any).views_this_week || 0,
        uniqueViewsThisMonth: (data as any).views_this_month || 0
      };
    } catch (error) {
      console.error('Error in getProfileViewSummary:', error);
      return null;
    }
  }

  /**
   * Get photo view summary from view
   */
  static async getPhotoViewSummary(photoUrl: string): Promise<PhotoViewStats | null> {
    try {
      const { data, error } = await supabase
        .from('photo_view_summary' as any)
        .select('*')
        .eq('photo_url', photoUrl)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No data found, return zero stats
          return {
            photoUrl,
            photoOwnerId: '', // Will be set by caller
            totalViews: 0,
            uniqueViewsToday: 0,
            uniqueViewsThisWeek: 0,
            uniqueViewsThisMonth: 0
          };
        }
        console.error('Error fetching photo view summary:', error);
        return null;
      }

      return {
        photoUrl,
        photoOwnerId: (data as any).photo_owner_id || '',
        totalViews: (data as any).total_views || 0,
        uniqueViewsToday: (data as any).views_today || 0,
        uniqueViewsThisWeek: (data as any).views_this_week || 0,
        uniqueViewsThisMonth: (data as any).views_this_month || 0
      };
    } catch (error) {
      console.error('Error in getPhotoViewSummary:', error);
      return null;
    }
  }
}
