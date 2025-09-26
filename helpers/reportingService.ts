import { supabaseServer } from './supabaseServer';

export interface ContentReport {
  id: string;
  reporter_id: string;
  target_type: 'post' | 'comment' | 'message' | 'conversation' | 'profile' | 'tipsnap_comment';
  target_id: string;
  reason: string;
  notes?: string;
  screenshot_url?: string;
  status: 'pending' | 'reviewed' | 'actioned' | 'dismissed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;
}

export interface ReportSubmission {
  target_type: 'post' | 'comment' | 'message' | 'conversation' | 'profile' | 'tipsnap_comment';
  target_id: string;
  reason: string;
  notes?: string;
  screenshot?: File;
}

export interface ModerationQueueItem {
  id: string;
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  notes?: string;
  screenshot_url?: string;
  status: string;
  priority: string;
  assigned_to?: string;
  created_at: string;
  reporter_username?: string;
  reporter_email?: string;
}

export interface ReportStatistics {
  total_reports: number;
  pending_reports: number;
  resolved_reports: number;
  reports_by_type: Record<string, number>;
  reports_by_reason: Record<string, number>;
  average_resolution_time: number;
}

export class ReportingService {
  // Submit a content report
  static async submitReport(reportData: ReportSubmission): Promise<string> {
    try {
      // Check if user can report (rate limiting)
      const { data: canReport, error: canReportError } = await supabaseServer.rpc('can_user_report');
      
      if (canReportError) {
        throw new Error('Failed to check report eligibility');
      }
      
      if (!canReport) {
        throw new Error('You have reached the daily limit for reports. Please try again tomorrow.');
      }

      // Upload screenshot if provided
      let screenshotUrl: string | undefined;
      if (reportData.screenshot) {
        screenshotUrl = await this.uploadScreenshot(reportData.screenshot);
      }

      // Create the report
      const { data, error } = await supabaseServer.rpc('create_content_report', {
        p_target_type: reportData.target_type,
        p_target_id: reportData.target_id,
        p_reason: reportData.reason,
        p_notes: reportData.notes || null,
        p_screenshot_url: screenshotUrl || null
      });

      if (error) {
        throw new Error(`Failed to submit report: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error submitting report:', error);
      throw error;
    }
  }

  // Upload screenshot to storage
  private static async uploadScreenshot(file: File): Promise<string> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `report-screenshots/${fileName}`;

      const { error: uploadError } = await supabaseServer.storage
        .from('public')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw new Error('Failed to upload screenshot');
      }

      const { data: { publicUrl } } = supabaseServer.storage
        .from('public')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading screenshot:', error);
      throw new Error('Failed to upload screenshot');
    }
  }

  // Get moderation queue
  static async getModerationQueue(
    limit: number = 50,
    offset: number = 0,
    status: string = 'pending',
    priority?: string
  ): Promise<ModerationQueueItem[]> {
    try {
      const { data, error } = await supabaseServer.rpc('get_moderation_queue', {
        p_limit: limit,
        p_offset: offset,
        p_status: status,
        p_priority: priority || null
      });

      if (error) {
        throw new Error(`Failed to fetch moderation queue: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching moderation queue:', error);
      throw error;
    }
  }

  // Update report status
  static async updateReportStatus(
    reportId: string,
    status: 'pending' | 'reviewed' | 'actioned' | 'dismissed',
    actionTaken?: string,
    actionDetails?: any
  ): Promise<boolean> {
    try {
      const { error } = await supabaseServer.rpc('update_report_status', {
        p_report_id: reportId,
        p_status: status,
        p_action_taken: actionTaken || null,
        p_action_details: actionDetails || null
      });

      if (error) {
        throw new Error(`Failed to update report status: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error updating report status:', error);
      throw error;
    }
  }

  // Get report statistics
  static async getReportStatistics(
    startDate?: string,
    endDate?: string
  ): Promise<ReportStatistics> {
    try {
      const { data, error } = await supabaseServer.rpc('get_report_statistics', {
        p_start_date: startDate || null,
        p_end_date: endDate || null
      });

      if (error) {
        throw new Error(`Failed to fetch report statistics: ${error.message}`);
      }

      return data?.[0] || {
        total_reports: 0,
        pending_reports: 0,
        resolved_reports: 0,
        reports_by_type: {},
        reports_by_reason: {},
        average_resolution_time: 0
      };
    } catch (error) {
      console.error('Error fetching report statistics:', error);
      throw error;
    }
  }

  // Get user's reports
  static async getUserReports(userId: string): Promise<ContentReport[]> {
    try {
      const { data, error } = await supabaseServer
        .from('content_reports')
        .select('*')
        .eq('reporter_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch user reports: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching user reports:', error);
      throw error;
    }
  }

  // Get report details
  static async getReportDetails(reportId: string): Promise<ContentReport | null> {
    try {
      const { data, error } = await supabaseServer
        .from('content_reports')
        .select('*')
        .eq('id', reportId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Report not found
        }
        throw new Error(`Failed to fetch report details: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error fetching report details:', error);
      throw error;
    }
  }

  // Add admin message to report
  static async addAdminMessage(
    reportId: string,
    message: string,
    isInternal: boolean = false
  ): Promise<string> {
    try {
      const { data, error } = await supabaseServer
        .from('admin_messages')
        .insert({
          report_id: reportId,
          sender_id: (await supabaseServer.auth.getUser()).data.user?.id,
          message,
          is_internal: isInternal
        })
        .select('id')
        .single();

      if (error) {
        throw new Error(`Failed to add admin message: ${error.message}`);
      }

      return data.id;
    } catch (error) {
      console.error('Error adding admin message:', error);
      throw error;
    }
  }

  // Get report messages
  static async getReportMessages(reportId: string): Promise<any[]> {
    try {
      const { data, error } = await supabaseServer
        .from('admin_messages')
        .select(`
          *,
          sender:profiles!admin_messages_sender_id_fkey(username, avatar_url)
        `)
        .eq('report_id', reportId)
        .order('created_at', { ascending: true });

      if (error) {
        throw new Error(`Failed to fetch report messages: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching report messages:', error);
      throw error;
    }
  }

  // Check if content has been reported
  static async isContentReported(
    targetType: string,
    targetId: string,
    userId?: string
  ): Promise<boolean> {
    try {
      let query = supabaseServer
        .from('content_reports')
        .select('id')
        .eq('target_type', targetType)
        .eq('target_id', targetId);

      if (userId) {
        query = query.eq('reporter_id', userId);
      }

      const { data, error } = await query.limit(1);

      if (error) {
        throw new Error(`Failed to check if content is reported: ${error.message}`);
      }

      return data && data.length > 0;
    } catch (error) {
      console.error('Error checking if content is reported:', error);
      return false;
    }
  }

  // Get moderation dashboard data
  static async getModerationDashboard(): Promise<any> {
    try {
      const { data, error } = await supabaseServer
        .from('v_moderation_dashboard')
        .select('*');

      if (error) {
        throw new Error(`Failed to fetch moderation dashboard: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching moderation dashboard:', error);
      throw error;
    }
  }

  // Assign report to moderator
  static async assignReport(reportId: string, moderatorId: string): Promise<boolean> {
    try {
      const { error } = await supabaseServer
        .from('content_reports')
        .update({ assigned_to: moderatorId })
        .eq('id', reportId);

      if (error) {
        throw new Error(`Failed to assign report: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error assigning report:', error);
      throw error;
    }
  }

  // Get report actions history
  static async getReportActions(reportId: string): Promise<any[]> {
    try {
      const { data, error } = await supabaseServer
        .from('report_actions')
        .select(`
          *,
          performer:profiles!report_actions_performed_by_fkey(username, avatar_url)
        `)
        .eq('report_id', reportId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch report actions: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching report actions:', error);
      throw error;
    }
  }

  // Bulk update report status
  static async bulkUpdateReportStatus(
    reportIds: string[],
    status: 'pending' | 'reviewed' | 'actioned' | 'dismissed',
    actionTaken?: string
  ): Promise<boolean> {
    try {
      const { error } = await supabaseServer
        .from('content_reports')
        .update({
          status,
          action_taken: actionTaken,
          reviewed_at: status !== 'pending' ? new Date().toISOString() : null,
          reviewed_by: status !== 'pending' ? (await supabaseServer.auth.getUser()).data.user?.id : null,
          updated_at: new Date().toISOString()
        })
        .in('id', reportIds);

      if (error) {
        throw new Error(`Failed to bulk update report status: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error bulk updating report status:', error);
      throw error;
    }
  }
}
