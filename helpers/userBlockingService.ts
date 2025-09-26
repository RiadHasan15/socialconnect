import { supabaseServer } from './supabaseServer';

export interface BlockAction {
  id: string;
  blockerId: string;
  blockedId: string;
  reason: string;
  category: 'harassment' | 'spam' | 'inappropriate_content' | 'fake_account' | 'other';
  evidence?: string[];
  createdAt: string;
  status: 'active' | 'appealed' | 'overturned' | 'expired';
}

export interface ReportAction {
  id: string;
  reporterId: string;
  reportedId: string;
  contentType: 'user' | 'post' | 'comment' | 'message';
  contentId?: string;
  reason: string;
  category: 'harassment' | 'spam' | 'inappropriate_content' | 'fake_account' | 'violence' | 'hate_speech' | 'other';
  description: string;
  evidence?: string[];
  status: 'pending' | 'under_review' | 'resolved' | 'dismissed';
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  action?: string;
}

export class UserBlockingService {
  // Block a user
  static async blockUser(
    blockerId: string,
    blockedId: string,
    reason: string,
    category: BlockAction['category'],
    evidence?: string[]
  ): Promise<BlockAction> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const blockAction: BlockAction = {
      id: crypto.randomUUID(),
      blockerId,
      blockedId,
      reason,
      category,
      evidence,
      createdAt: new Date().toISOString(),
      status: 'active'
    };

    const { error } = await supabaseServer
      .from('user_blocks')
      .insert({
        id: blockAction.id,
        blocker_id: blockerId,
        blocked_id: blockedId,
        reason,
        category,
        evidence: evidence || [],
        created_at: blockAction.createdAt,
        status: blockAction.status
      });

    if (error) throw error;

    // Remove any existing connections
    await this.removeConnections(blockerId, blockedId);

    return blockAction;
  }

  // Unblock a user
  static async unblockUser(blockerId: string, blockedId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('user_blocks')
      .update({ status: 'overturned' })
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId)
      .eq('status', 'active');

    if (error) throw error;
  }

  // Check if user is blocked
  static async isUserBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const { data, error } = await supabaseServer
      .from('user_blocks')
      .select('id')
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId)
      .eq('status', 'active')
      .single();

    return !error && !!data;
  }

  // Get blocked users for a user
  static async getBlockedUsers(userId: string): Promise<BlockAction[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('user_blocks')
      .select(`
        *,
        blocked_user:profiles!user_blocks_blocked_id_fkey(id, username, display_name, avatar_url)
      `)
      .eq('blocker_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map(block => ({
      id: block.id,
      blockerId: block.blocker_id,
      blockedId: block.blocked_id,
      reason: block.reason,
      category: block.category,
      evidence: block.evidence,
      createdAt: block.created_at,
      status: block.status
    }));
  }

  // Report a user or content
  static async reportUser(
    reporterId: string,
    reportedId: string,
    contentType: ReportAction['contentType'],
    contentId: string | undefined,
    reason: string,
    category: ReportAction['category'],
    description: string,
    evidence?: string[]
  ): Promise<ReportAction> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const reportAction: ReportAction = {
      id: crypto.randomUUID(),
      reporterId,
      reportedId,
      contentType,
      contentId,
      reason,
      category,
      description,
      evidence,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    const { error } = await supabaseServer
      .from('user_reports')
      .insert({
        id: reportAction.id,
        reporter_id: reporterId,
        reported_id: reportedId,
        content_type: contentType,
        content_id: contentId,
        reason,
        category,
        description,
        evidence: evidence || [],
        status: reportAction.status,
        created_at: reportAction.createdAt
      });

    if (error) throw error;

    // Check for automatic actions based on report count
    await this.checkAutomaticActions(reportedId, category);

    return reportAction;
  }

  // Get reports for admin review
  static async getPendingReports(limit: number = 50): Promise<ReportAction[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('user_reports')
      .select(`
        *,
        reporter:profiles!user_reports_reporter_id_fkey(id, username, display_name),
        reported:profiles!user_reports_reported_id_fkey(id, username, display_name, avatar_url)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error || !data) return [];

    return data.map(report => ({
      id: report.id,
      reporterId: report.reporter_id,
      reportedId: report.reported_id,
      contentType: report.content_type,
      contentId: report.content_id,
      reason: report.reason,
      category: report.category,
      description: report.description,
      evidence: report.evidence,
      status: report.status,
      createdAt: report.created_at,
      reviewedAt: report.reviewed_at,
      reviewedBy: report.reviewed_by,
      action: report.action
    }));
  }

  // Review and resolve a report
  static async resolveReport(
    reportId: string,
    reviewerId: string,
    action: 'warn' | 'suspend' | 'ban' | 'dismiss',
    notes?: string
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { data: report, error: fetchError } = await supabaseServer
      .from('user_reports')
      .select('*')
      .eq('id', reportId)
      .single();

    if (fetchError || !report) throw new Error('Report not found');

    // Update report status
    const { error: updateError } = await supabaseServer
      .from('user_reports')
      .update({
        status: 'resolved',
        reviewed_at: new Date().toISOString(),
        reviewed_by: reviewerId,
        action,
        notes
      })
      .eq('id', reportId);

    if (updateError) throw updateError;

    // Take action based on resolution
    await this.executeReportAction(report.reported_id, action, notes);
  }

  // Execute action based on report resolution
  private static async executeReportAction(
    userId: string,
    action: string,
    notes?: string
  ): Promise<void> {
    if (!supabaseServer) return;

    switch (action) {
      case 'warn':
        await this.issueWarning(userId, notes);
        break;
      case 'suspend':
        await this.suspendUser(userId, 7, notes); // 7 day suspension
        break;
      case 'ban':
        await this.banUser(userId, notes);
        break;
    }
  }

  // Issue warning to user
  private static async issueWarning(userId: string, reason?: string): Promise<void> {
    if (!supabaseServer) return;

    await supabaseServer
      .from('user_warnings')
      .insert({
        user_id: userId,
        reason: reason || 'Community guidelines violation',
        issued_at: new Date().toISOString(),
        status: 'active'
      });
  }

  // Suspend user temporarily
  private static async suspendUser(userId: string, days: number, reason?: string): Promise<void> {
    if (!supabaseServer) return;

    const suspendedUntil = new Date();
    suspendedUntil.setDate(suspendedUntil.getDate() + days);

    await supabaseServer
      .from('profiles')
      .update({
        suspended: true,
        suspended_until: suspendedUntil.toISOString(),
        suspension_reason: reason || 'Community guidelines violation'
      })
      .eq('id', userId);
  }

  // Ban user permanently
  private static async banUser(userId: string, reason?: string): Promise<void> {
    if (!supabaseServer) return;

    await supabaseServer
      .from('profiles')
      .update({
        banned: true,
        banned_at: new Date().toISOString(),
        ban_reason: reason || 'Severe community guidelines violation'
      })
      .eq('id', userId);
  }

  // Check for automatic actions based on report count
  private static async checkAutomaticActions(userId: string, category: string): Promise<void> {
    if (!supabaseServer) return;

    // Get recent reports for this user
    const { data: recentReports, error } = await supabaseServer
      .from('user_reports')
      .select('*')
      .eq('reported_id', userId)
      .eq('status', 'pending')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()); // Last 24 hours

    if (error || !recentReports) return;

    const reportCount = recentReports.length;

    // Automatic actions based on report count
    if (reportCount >= 5) {
      await this.suspendUser(userId, 1, 'Multiple reports in 24 hours');
    } else if (reportCount >= 3) {
      await this.issueWarning(userId, 'Multiple reports in 24 hours');
    }
  }

  // Remove connections between users (follows, friends, etc.)
  private static async removeConnections(userId1: string, userId2: string): Promise<void> {
    if (!supabaseServer) return;

    // Remove follows
    await supabaseServer
      .from('follows')
      .delete()
      .or(`follower_id.eq.${userId1},follower_id.eq.${userId2}`)
      .or(`following_id.eq.${userId1},following_id.eq.${userId2}`);

    // Remove friend requests
    await supabaseServer
      .from('friend_requests')
      .delete()
      .or(`sender_id.eq.${userId1},sender_id.eq.${userId2}`)
      .or(`receiver_id.eq.${userId1},receiver_id.eq.${userId2}`);
  }

  // Get user's report history
  static async getUserReportHistory(userId: string): Promise<ReportAction[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('user_reports')
      .select('*')
      .or(`reporter_id.eq.${userId},reported_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) return [];

    return data.map(report => ({
      id: report.id,
      reporterId: report.reporter_id,
      reportedId: report.reported_id,
      contentType: report.content_type,
      contentId: report.content_id,
      reason: report.reason,
      category: report.category,
      description: report.description,
      evidence: report.evidence,
      status: report.status,
      createdAt: report.created_at,
      reviewedAt: report.reviewed_at,
      reviewedBy: report.reviewed_by,
      action: report.action
    }));
  }

  // Get blocking statistics
  static async getBlockingStats(): Promise<{
    totalBlocks: number;
    totalReports: number;
    pendingReports: number;
    resolvedReports: number;
    topReportCategories: Record<string, number>;
  }> {
    if (!supabaseServer) {
      return {
        totalBlocks: 0,
        totalReports: 0,
        pendingReports: 0,
        resolvedReports: 0,
        topReportCategories: {}
      };
    }

    try {
      const [blocksResult, reportsResult] = await Promise.all([
        supabaseServer.from('user_blocks').select('id', { count: 'exact' }),
        supabaseServer.from('user_reports').select('category, status', { count: 'exact' })
      ]);

      const totalBlocks = blocksResult.count || 0;
      const totalReports = reportsResult.count || 0;
      
      const pendingReports = reportsResult.data?.filter(r => r.status === 'pending').length || 0;
      const resolvedReports = reportsResult.data?.filter(r => r.status === 'resolved').length || 0;

      const categoryCounts: Record<string, number> = {};
      reportsResult.data?.forEach(report => {
        categoryCounts[report.category] = (categoryCounts[report.category] || 0) + 1;
      });

      return {
        totalBlocks,
        totalReports,
        pendingReports,
        resolvedReports,
        topReportCategories: categoryCounts
      };
    } catch (error) {
      console.error('Error getting blocking stats:', error);
      return {
        totalBlocks: 0,
        totalReports: 0,
        pendingReports: 0,
        resolvedReports: 0,
        topReportCategories: {}
      };
    }
  }
}
