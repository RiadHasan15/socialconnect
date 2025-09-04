/**
 * Content Moderation Service
 * Handles content reports and moderation actions
 * Created: January 3, 2025
 */

import { supabase } from '../supabase/client';

export interface ContentReport {
  report_id: string;
  post_id: string;
  post_content: string;
  post_author_id: string;
  post_author_username: string;
  post_author_display_name: string;
  reported_by_id: string;
  reported_by_username: string;
  report_reason: string;
  report_description?: string;
  status: 'pending' | 'under_review' | 'resolved_approved' | 'resolved_removed' | 'dismissed';
  created_at: string;
  updated_at: string;
  hours_ago?: number;
}

export interface ModerationAction {
  id: string;
  report_id: string;
  moderator_id: string;
  action_type: 'review_started' | 'content_approved' | 'content_removed' | 'user_warned' | 'user_suspended' | 'user_banned' | 'report_dismissed';
  action_reason?: string;
  created_at: string;
}

export interface ModerationStats {
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  dismissedReports: number;
  reportsThisWeek: number;
  averageResolutionTime: number;
}

export class ContentModerationService {
  /**
   * Get moderation queue (pending and under review reports)
   */
  static async getModerationQueue(
    limit: number = 50,
    offset: number = 0
  ): Promise<{ reports: ContentReport[], total: number }> {
    try {
      // Get reports using the database function
      const { data: reports, error: reportsError } = await supabase
        .rpc('get_moderation_queue', {
          limit_count: limit,
          offset_count: offset
        });

      if (reportsError) {
        console.error('Error fetching moderation queue:', reportsError);
        return { reports: [], total: 0 };
      }

      // Get total count
      const { count, error: countError } = await supabase
        .from('content_reports')
        .select('*', { count: 'exact', head: true })
        .in('status', ['pending', 'under_review']);

      if (countError) {
        console.error('Error fetching report count:', countError);
        return { reports: reports || [], total: 0 };
      }

      return {
        reports: reports || [],
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getModerationQueue:', error);
      return { reports: [], total: 0 };
    }
  }

  /**
   * Get moderation statistics
   */
  static async getModerationStats(): Promise<ModerationStats> {
    try {
      const { data: stats, error } = await supabase
        .from('content_reports')
        .select('status, created_at');

      if (error) {
        console.error('Error fetching moderation stats:', error);
        return {
          totalReports: 0,
          pendingReports: 0,
          resolvedReports: 0,
          dismissedReports: 0,
          reportsThisWeek: 0,
          averageResolutionTime: 0
        };
      }

      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const totalReports = stats.length;
      const pendingReports = stats.filter(s => s.status === 'pending').length;
      const resolvedReports = stats.filter(s => s.status.startsWith('resolved_')).length;
      const dismissedReports = stats.filter(s => s.status === 'dismissed').length;
      const reportsThisWeek = stats.filter(s => new Date(s.created_at) >= weekAgo).length;

      // Calculate average resolution time (simplified)
      const resolvedWithTimes = stats.filter(s => s.status.startsWith('resolved_'));
      const averageResolutionTime = resolvedWithTimes.length > 0 
        ? resolvedWithTimes.reduce((sum, s) => {
            const created = new Date(s.created_at);
            const resolved = new Date(s.created_at); // This would need to be actual resolution time
            return sum + (resolved.getTime() - created.getTime()) / (1000 * 60 * 60); // hours
          }, 0) / resolvedWithTimes.length
        : 0;

      return {
        totalReports,
        pendingReports,
        resolvedReports,
        dismissedReports,
        reportsThisWeek,
        averageResolutionTime
      };
    } catch (error) {
      console.error('Error in getModerationStats:', error);
      return {
        totalReports: 0,
        pendingReports: 0,
        resolvedReports: 0,
        dismissedReports: 0,
        reportsThisWeek: 0,
        averageResolutionTime: 0
      };
    }
  }

  /**
   * Resolve a content report
   */
  static async resolveReport(
    reportId: string,
    actionType: ModerationAction['action_type'],
    actionReason?: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return { success: false, message: 'User not authenticated' };
      }

      const { data, error } = await supabase
        .rpc('resolve_content_report', {
          report_uuid: reportId,
          moderator_uuid: user.id,
          action_type_param: actionType,
          action_reason_param: actionReason
        });

      if (error) {
        console.error('Error resolving report:', error);
        return { success: false, message: error.message };
      }

      return data || { success: true, message: 'Report resolved successfully' };
    } catch (error) {
      console.error('Error in resolveReport:', error);
      return { success: false, message: 'Failed to resolve report' };
    }
  }

  /**
   * Get report history
   */
  static async getReportHistory(
    limit: number = 50,
    offset: number = 0
  ): Promise<{ reports: ContentReport[], total: number }> {
    try {
      const { data: reports, error } = await supabase
        .from('moderation_queue_view')
        .select('*')
        .not('status', 'in', '(pending,under_review)')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('Error fetching report history:', error);
        return { reports: [], total: 0 };
      }

      const { count, error: countError } = await supabase
        .from('content_reports')
        .select('*', { count: 'exact', head: true })
        .not('status', 'in', '(pending,under_review)');

      if (countError) {
        console.error('Error fetching history count:', countError);
        return { reports: reports || [], total: 0 };
      }

      return {
        reports: reports || [],
        total: count || 0
      };
    } catch (error) {
      console.error('Error in getReportHistory:', error);
      return { reports: [], total: 0 };
    }
  }

  /**
   * Get moderation actions for a specific report
   */
  static async getReportActions(reportId: string): Promise<ModerationAction[]> {
    try {
      const { data: actions, error } = await supabase
        .from('moderation_actions')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching report actions:', error);
        return [];
      }

      return actions || [];
    } catch (error) {
      console.error('Error in getReportActions:', error);
      return [];
    }
  }

  /**
   * Create a new content report
   */
  static async createReport(
    postId: string,
    reason: string,
    description?: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return { success: false, message: 'User not authenticated' };
      }

      const { error } = await supabase
        .from('content_reports')
        .insert({
          post_id: postId,
          reported_by: user.id,
          report_reason: reason,
          report_description: description
        });

      if (error) {
        console.error('Error creating report:', error);
        return { success: false, message: error.message };
      }

      return { success: true, message: 'Report submitted successfully' };
    } catch (error) {
      console.error('Error in createReport:', error);
      return { success: false, message: 'Failed to create report' };
    }
  }

  /**
   * Get report reasons for dropdown
   */
  static getReportReasons(): Array<{ value: string; label: string }> {
    return [
      { value: 'inappropriate_content', label: 'Inappropriate Content' },
      { value: 'spam', label: 'Spam' },
      { value: 'harassment', label: 'Harassment' },
      { value: 'hate_speech', label: 'Hate Speech' },
      { value: 'violence', label: 'Violence' },
      { value: 'copyright_infringement', label: 'Copyright Infringement' },
      { value: 'fake_news', label: 'Fake News' },
      { value: 'adult_content', label: 'Adult Content' },
      { value: 'other', label: 'Other' }
    ];
  }

  /**
   * Format time ago
   */
  static formatTimeAgo(hoursAgo: number): string {
    if (hoursAgo < 1) {
      return 'Just now';
    } else if (hoursAgo < 24) {
      return `${Math.floor(hoursAgo)} hours ago`;
    } else {
      const days = Math.floor(hoursAgo / 24);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    }
  }

  /**
   * Get status badge variant
   */
  static getStatusBadgeVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
      case 'pending':
        return 'outline';
      case 'under_review':
        return 'secondary';
      case 'resolved_approved':
        return 'default';
      case 'resolved_removed':
        return 'destructive';
      case 'dismissed':
        return 'outline';
      default:
        return 'outline';
    }
  }
}
