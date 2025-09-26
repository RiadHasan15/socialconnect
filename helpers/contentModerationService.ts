import { supabaseServer } from './supabaseServer';
import { ReportNotificationService } from './reportNotificationService';

export interface ModerationResult {
  id: string;
  contentId: string;
  contentType: 'post' | 'comment' | 'message' | 'profile';
  userId: string;
  content: string;
  moderationScore: number;
  flaggedCategories: string[];
  confidence: number;
  action: 'approved' | 'flagged' | 'hidden' | 'removed';
  reason?: string;
  moderatedAt: string;
  moderatedBy?: string;
  appealStatus?: 'none' | 'pending' | 'approved' | 'denied';
}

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
  report_description: string;
  status: string;
  created_at: string;
  updated_at: string;
  hours_ago?: number;
}

export interface ModerationAction {
  id: string;
  report_id: string;
  moderator_id: string;
  action_type: 'content_approved' | 'content_removed' | 'user_warned' | 'user_banned' | 'report_dismissed';
  action_reason?: string;
  created_at: string;
}

export interface ModerationStats {
  pendingReports: number;
  resolvedReports: number;
  reportsThisWeek: number;
  averageResolutionTime: number;
}

export class ContentModerationService {
  // AI-powered content analysis
  static async analyzeContent(
    content: string,
    contentType: ModerationResult['contentType'],
    userId: string
  ): Promise<ModerationResult> {
    const moderationResult: ModerationResult = {
      id: crypto.randomUUID(),
      contentId: crypto.randomUUID(),
      contentType,
      userId,
      content,
      moderationScore: 0,
      flaggedCategories: [],
      confidence: 0,
      action: 'approved',
      moderatedAt: new Date().toISOString()
    };

    // Analyze content for various issues
    const analysis = await this.performContentAnalysis(content);
    
    moderationResult.moderationScore = analysis.score;
    moderationResult.flaggedCategories = analysis.categories;
    moderationResult.confidence = analysis.confidence;
    moderationResult.action = this.determineAction(analysis.score, analysis.categories);

    // Store moderation result
    await this.storeModerationResult(moderationResult);

    // Take automatic action if needed
    if (moderationResult.action !== 'approved') {
      await this.executeModerationAction(moderationResult);
    }

    return moderationResult;
  }

  // Perform comprehensive content analysis
  private static async performContentAnalysis(content: string): Promise<{
    score: number;
    categories: string[];
    confidence: number;
  }> {
    const categories: string[] = [];
    let score = 0;
    let confidence = 0;

    // Check for profanity
    const profanityResult = this.checkProfanity(content);
    if (profanityResult.detected) {
      categories.push('profanity');
      score += profanityResult.severity * 20;
      confidence += 0.8;
    }

    // Check for hate speech
    const hateSpeechResult = this.checkHateSpeech(content);
    if (hateSpeechResult.detected) {
      categories.push('hate_speech');
      score += hateSpeechResult.severity * 30;
      confidence += 0.9;
    }

    // Check for spam
    const spamResult = this.checkSpam(content);
    if (spamResult.detected) {
      categories.push('spam');
      score += spamResult.severity * 15;
      confidence += 0.7;
    }

    // Check for harassment
    const harassmentResult = this.checkHarassment(content);
    if (harassmentResult.detected) {
      categories.push('harassment');
      score += harassmentResult.severity * 25;
      confidence += 0.8;
    }

    // Check for violence
    const violenceResult = this.checkViolence(content);
    if (violenceResult.detected) {
      categories.push('violence');
      score += violenceResult.severity * 35;
      confidence += 0.9;
    }

    return {
      score: Math.min(score, 100),
      categories,
      confidence: Math.min(confidence, 1.0)
    };
  }

  // Check for profanity
  private static checkProfanity(content: string): { detected: boolean; severity: number } {
    const profanityWords = [
      'fuck', 'shit', 'damn', 'bitch', 'asshole', 'bastard', 'cunt', 'piss',
      'hell', 'crap', 'dick', 'pussy', 'whore', 'slut', 'fag', 'nigger'
    ];

    const lowerContent = content.toLowerCase();
    let detected = false;
    let severity = 0;

    for (const word of profanityWords) {
      if (lowerContent.includes(word)) {
        detected = true;
        severity = Math.max(severity, 2);
      }
    }

    return { detected, severity };
  }

  // Check for hate speech
  private static checkHateSpeech(content: string): { detected: boolean; severity: number } {
    const hateSpeechPatterns = [
      /kill\s+(all\s+)?(jews|muslims|blacks|whites|asians|gays|trans)/i,
      /(jews|muslims|blacks|whites|asians|gays|trans)\s+(should\s+)?die/i,
      /(nazi|hitler|kkk|white\s+supremacy)/i
    ];

    let detected = false;
    let severity = 0;

    for (const pattern of hateSpeechPatterns) {
      if (pattern.test(content)) {
        detected = true;
        severity = 3;
        break;
      }
    }

    return { detected, severity };
  }

  // Check for spam
  private static checkSpam(content: string): { detected: boolean; severity: number } {
    const spamIndicators = [
      /(click\s+here|buy\s+now|free\s+money|make\s+money\s+fast)/i,
      /(http|www\.|\.com|\.net|\.org)/g,
      /(follow\s+me|subscribe|like\s+and\s+share)/i
    ];

    let detected = false;
    let severity = 0;

    const linkCount = (content.match(/(http|www\.|\.com|\.net|\.org)/g) || []).length;
    if (linkCount > 3) {
      detected = true;
      severity = 2;
    }

    for (const pattern of spamIndicators) {
      if (pattern.test(content)) {
        detected = true;
        severity = Math.max(severity, 1);
      }
    }

    return { detected, severity };
  }

  // Check for harassment
  private static checkHarassment(content: string): { detected: boolean; severity: number } {
    const harassmentPatterns = [
      /(you\s+are\s+)?(ugly|stupid|worthless|pathetic|loser)/i,
      /(go\s+kill\s+yourself|kys|die)/i,
      /(threat|threaten|hurt\s+you|beat\s+you)/i
    ];

    let detected = false;
    let severity = 0;

    for (const pattern of harassmentPatterns) {
      if (pattern.test(content)) {
        detected = true;
        severity = 3;
        break;
      }
    }

    return { detected, severity };
  }

  // Check for violence
  private static checkViolence(content: string): { detected: boolean; severity: number } {
    const violencePatterns = [
      /(kill|murder|death|violence|weapon|gun|knife|bomb)/i,
      /(hurt|harm|attack|fight|beat|punch|kick)/i,
      /(suicide|self\s+harm|cut\s+myself)/i
    ];

    let detected = false;
    let severity = 0;

    for (const pattern of violencePatterns) {
      if (pattern.test(content)) {
        detected = true;
        severity = 4;
        break;
      }
    }

    return { detected, severity };
  }

  // Determine moderation action based on score and categories
  private static determineAction(score: number, categories: string[]): ModerationResult['action'] {
    if (score >= 80 || categories.includes('violence') || categories.includes('hate_speech')) {
      return 'removed';
    } else if (score >= 60 || categories.includes('harassment')) {
      return 'hidden';
    } else if (score >= 40) {
      return 'flagged';
    } else {
      return 'approved';
    }
  }

  // Store moderation result
  private static async storeModerationResult(result: ModerationResult): Promise<void> {
    if (!supabaseServer) return;

    try {
      await supabaseServer
        .from('content_moderation')
        .insert({
          id: result.id,
          content_id: result.contentId,
          content_type: result.contentType,
          user_id: result.userId,
          content: result.content,
          moderation_score: result.moderationScore,
          flagged_categories: result.flaggedCategories,
          confidence: result.confidence,
          action: result.action,
          reason: result.reason,
          moderated_at: result.moderatedAt,
          moderated_by: result.moderatedBy,
          appeal_status: result.appealStatus || 'none'
        });
    } catch (error) {
      console.error('Failed to store moderation result:', error);
    }
  }

  // Execute moderation action
  private static async executeModerationAction(result: ModerationResult): Promise<void> {
    if (!supabaseServer) return;

    try {
      switch (result.action) {
        case 'removed':
          await this.removeContent(result.contentId, result.contentType);
          break;
        case 'hidden':
          await this.hideContent(result.contentId, result.contentType);
          break;
        case 'flagged':
          await this.flagContent(result.contentId, result.contentType);
          break;
      }
    } catch (error) {
      console.error('Failed to execute moderation action:', error);
    }
  }

  // Remove content
  private static async removeContent(contentId: string, contentType: string): Promise<void> {
    if (!supabaseServer) return;

    const tableMap: Record<string, string> = {
      'post': 'posts',
      'comment': 'comments',
      'message': 'messages',
      'profile': 'profiles'
    };

    const table = tableMap[contentType];
    if (table) {
      await supabaseServer
        .from(table)
        .update({ deleted: true, deleted_at: new Date().toISOString() })
        .eq('id', contentId);
    }
  }

  // Hide content
  private static async hideContent(contentId: string, contentType: string): Promise<void> {
    if (!supabaseServer) return;

    const tableMap: Record<string, string> = {
      'post': 'posts',
      'comment': 'comments',
      'message': 'messages'
    };

    const table = tableMap[contentType];
    if (table) {
      await supabaseServer
        .from(table)
        .update({ hidden: true, hidden_at: new Date().toISOString() })
        .eq('id', contentId);
    }
  }

  // Flag content
  private static async flagContent(contentId: string, contentType: string): Promise<void> {
    if (!supabaseServer) return;

    const tableMap: Record<string, string> = {
      'post': 'posts',
      'comment': 'comments',
      'message': 'messages'
    };

    const table = tableMap[contentType];
    if (table) {
      await supabaseServer
        .from(table)
        .update({ flagged: true, flagged_at: new Date().toISOString() })
        .eq('id', contentId);
    }
  }

  // Get moderation statistics
  static async getModerationStats(): Promise<{
    totalModerated: number;
    approved: number;
    flagged: number;
    hidden: number;
    removed: number;
    topCategories: Record<string, number>;
  }> {
    if (!supabaseServer) {
      return {
        totalModerated: 0,
        approved: 0,
        flagged: 0,
        hidden: 0,
        removed: 0,
        topCategories: {}
      };
    }

    try {
      const { data, error } = await supabaseServer
        .from('content_moderation')
        .select('action, flagged_categories');

      if (error || !data) {
        return {
          totalModerated: 0,
          approved: 0,
          flagged: 0,
          hidden: 0,
          removed: 0,
          topCategories: {}
        };
      }

      const stats = {
        totalModerated: data.length,
        approved: data.filter(d => d.action === 'approved').length,
        flagged: data.filter(d => d.action === 'flagged').length,
        hidden: data.filter(d => d.action === 'hidden').length,
        removed: data.filter(d => d.action === 'removed').length,
        topCategories: {} as Record<string, number>
      };

      data.forEach(item => {
        item.flagged_categories?.forEach((category: string) => {
          stats.topCategories[category] = (stats.topCategories[category] || 0) + 1;
        });
      });

      return stats;
    } catch (error) {
      console.error('Error getting moderation stats:', error);
      return {
        totalModerated: 0,
        approved: 0,
        flagged: 0,
        hidden: 0,
        removed: 0,
        topCategories: {}
      };
    }
  }

  // Get moderation queue for admin review
  static async getModerationQueue(limit: number = 50, offset: number = 0): Promise<{
    reports: ContentReport[];
    total: number;
  }> {
    if (!supabaseServer) {
      return { reports: [], total: 0 };
    }

    try {
      const { data, error } = await supabaseServer.rpc('get_moderation_queue', {
        limit_count: limit,
        offset_count: offset
      });

      if (error) {
        console.error('Error fetching moderation queue:', error);
        return { reports: [], total: 0 };
      }

      return {
        reports: data || [],
        total: data?.length || 0
      };
    } catch (error) {
      console.error('Error in getModerationQueue:', error);
      return { reports: [], total: 0 };
    }
  }

  // Resolve a content report with notifications
  static async resolveReport(
    reportId: string,
    actionType: ModerationAction['action_type'],
    actionReason?: string
  ): Promise<{ success: boolean; message: string }> {
    if (!supabaseServer) {
      return { success: false, message: 'Service unavailable' };
    }

    try {
      // Get current user (admin performing the action)
      const { data: { user } } = await supabaseServer.auth.getUser();
      if (!user) {
        return { success: false, message: 'User not authenticated' };
      }

      // Get report details before resolving
      const { data: reportData, error: reportError } = await supabaseServer
        .from('content_reports')
        .select(`
          *,
          reported_by:profiles!content_reports_reported_by_fkey(id, username),
          post:posts(user_id, caption)
        `)
        .eq('id', reportId)
        .single();

      if (reportError || !reportData) {
        return { success: false, message: 'Report not found' };
      }

      // Resolve the report using the database function
      const { data: result, error } = await supabaseServer.rpc('resolve_content_report', {
        report_uuid: reportId,
        moderator_uuid: user.id,
        action_type_param: actionType,
        action_reason_param: actionReason
      });

      if (error) {
        console.error('Error resolving report:', error);
        return { success: false, message: 'Failed to resolve report' };
      }

      // Send notifications after successful resolution
      try {
        // Notify the reporter
        await ReportNotificationService.notifyReporter({
          reportId,
          actionType,
          actionReason,
          reporterId: reportData.reported_by?.id,
          targetUserId: reportData.post?.user_id,
          targetType: 'post',
          targetTitle: reportData.post?.caption
        });

        // Send message to target user if action was taken
        if (['content_removed', 'user_warned', 'user_banned'].includes(actionType)) {
          const title = ReportNotificationService.getAdminMessageTitle(actionType);
          const message = ReportNotificationService.generateAdminMessageContent(
            actionType,
            actionReason,
            'post'
          );

          await ReportNotificationService.sendAdminMessage({
            userId: reportData.post?.user_id,
            reportId,
            title,
            message,
            actionType
          });
        }
      } catch (notificationError) {
        console.error('Error sending notifications:', notificationError);
        // Don't fail the whole operation if notifications fail
      }

      return { success: true, message: 'Report resolved successfully' };
    } catch (error) {
      console.error('Error in resolveReport:', error);
      return { success: false, message: 'An unexpected error occurred' };
    }
  }

  // Get report history
  static async getReportHistory(limit: number = 50, offset: number = 0): Promise<{
    reports: ContentReport[];
    total: number;
  }> {
    if (!supabaseServer) {
      return { reports: [], total: 0 };
    }

    try {
      const { data, error } = await supabaseServer
        .from('content_reports')
        .select(`
          *,
          profiles:reported_by(username, display_name),
          posts(id, content_text, user_id)
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('Error fetching report history:', error);
        return { reports: [], total: 0 };
      }

      // Transform data to match ContentReport interface
      const reports = (data || []).map(report => ({
        report_id: report.id,
        post_id: report.post_id,
        post_content: report.posts?.content_text || '',
        post_author_id: report.posts?.user_id || '',
        post_author_username: '',
        post_author_display_name: '',
        reported_by_id: report.reported_by,
        reported_by_username: report.profiles?.username || '',
        report_reason: report.report_reason,
        report_description: report.report_description || '',
        status: report.status,
        created_at: report.created_at,
        updated_at: report.updated_at
      }));

      return {
        reports,
        total: reports.length
      };
    } catch (error) {
      console.error('Error in getReportHistory:', error);
      return { reports: [], total: 0 };
    }
  }

  // Get actions taken on a specific report
  static async getReportActions(reportId: string): Promise<ModerationAction[]> {
    if (!supabaseServer) {
      return [];
    }

    try {
      const { data, error } = await supabaseServer
        .from('moderation_actions')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching report actions:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getReportActions:', error);
      return [];
    }
  }

  // Create a new report
  static async createReport(
    postId: string,
    reason: string,
    description?: string
  ): Promise<{ success: boolean; message: string }> {
    if (!supabaseServer) {
      return { success: false, message: 'Service unavailable' };
    }

    try {
      const { data: { user } } = await supabaseServer.auth.getUser();
      if (!user) {
        return { success: false, message: 'User not authenticated' };
      }

      const { error } = await supabaseServer
        .from('content_reports')
        .insert({
          post_id: postId,
          reported_by: user.id,
          report_reason: reason,
          report_description: description,
          status: 'pending'
        });

      if (error) {
        console.error('Error creating report:', error);
        return { success: false, message: 'Failed to create report' };
      }

      return { success: true, message: 'Report created successfully' };
    } catch (error) {
      console.error('Error in createReport:', error);
      return { success: false, message: 'An unexpected error occurred' };
    }
  }

  // Get moderation statistics
  static async getModerationStatsForReporting(): Promise<ModerationStats> {
    if (!supabaseServer) {
      return {
        pendingReports: 0,
        resolvedReports: 0,
        reportsThisWeek: 0,
        averageResolutionTime: 0
      };
    }

    try {
      // Get pending reports
      const { data: pendingData } = await supabaseServer
        .from('content_reports')
        .select('id')
        .eq('status', 'pending');

      // Get resolved reports
      const { data: resolvedData } = await supabaseServer
        .from('content_reports')
        .select('id')
        .in('status', ['resolved_approved', 'resolved_removed', 'dismissed']);

      // Get reports from this week
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const { data: thisWeekData } = await supabaseServer
        .from('content_reports')
        .select('id')
        .gte('created_at', oneWeekAgo.toISOString());

      // Calculate average resolution time
      const { data: resolvedWithTimes } = await supabaseServer
        .from('content_reports')
        .select('created_at, updated_at')
        .in('status', ['resolved_approved', 'resolved_removed', 'dismissed'])
        .not('updated_at', 'is', null)
        .limit(100);

      let averageResolutionTime = 0;
      if (resolvedWithTimes && resolvedWithTimes.length > 0) {
        const totalTime = resolvedWithTimes.reduce((sum, report) => {
          const created = new Date(report.created_at);
          const updated = new Date(report.updated_at);
          return sum + (updated.getTime() - created.getTime());
        }, 0);
        averageResolutionTime = totalTime / (resolvedWithTimes.length * 1000 * 60 * 60); // Convert to hours
      }

      return {
        pendingReports: pendingData?.length || 0,
        resolvedReports: resolvedData?.length || 0,
        reportsThisWeek: thisWeekData?.length || 0,
        averageResolutionTime
      };
    } catch (error) {
      console.error('Error getting moderation stats for reporting:', error);
      return {
        pendingReports: 0,
        resolvedReports: 0,
        reportsThisWeek: 0,
        averageResolutionTime: 0
      };
    }
  }
}