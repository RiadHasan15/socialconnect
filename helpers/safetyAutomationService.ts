import { supabaseServer } from './supabaseServer';

export interface SafetyRule {
  id: string;
  name: string;
  description: string;
  condition: string;
  action: string;
  enabled: boolean;
  priority: number;
  threshold: number;
  timeWindow: number; // in minutes
  created_at: string;
  updated_at: string;
}

export interface AbuseDetection {
  userId: string;
  ipAddress: string;
  signalScore: number;
  violations: string[];
  lastViolation: string;
  isBlocked: boolean;
  blockReason?: string;
  blockExpires?: string;
}

export interface SafetyIncident {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  userId?: string;
  contentId?: string;
  evidence: any;
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  created_at: string;
}

export class SafetyAutomationService {
  private static readonly SAFETY_RULES: SafetyRule[] = [
    {
      id: 'duplicate_reports',
      name: 'Duplicate Report Aggregation',
      description: 'Aggregate multiple reports of the same content within a time window',
      condition: 'same_target_multiple_reports',
      action: 'auto_hide_pending_review',
      enabled: true,
      priority: 1,
      threshold: 3, // 3 reports
      timeWindow: 60, // 1 hour
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'severe_content_auto_hide',
      name: 'Severe Content Auto-Hide',
      description: 'Automatically hide content with severe violation reports',
      condition: 'severe_violation_reports',
      action: 'auto_hide_content',
      enabled: true,
      priority: 1,
      threshold: 2, // 2 reports
      timeWindow: 30, // 30 minutes
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'report_rate_limiting',
      name: 'Report Rate Limiting',
      description: 'Limit reports per user/IP to prevent abuse',
      condition: 'excessive_reporting',
      action: 'rate_limit_reports',
      enabled: true,
      priority: 2,
      threshold: 10, // 10 reports
      timeWindow: 1440, // 24 hours
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'abuse_signal_scoring',
      name: 'Abuse Signal Scoring',
      description: 'Score users based on report patterns and violations',
      condition: 'abuse_signal_detection',
      action: 'score_user_risk',
      enabled: true,
      priority: 3,
      threshold: 5, // 5 violations
      timeWindow: 10080, // 7 days
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  // Process new report and apply safety rules
  static async processReport(reportData: {
    target_type: string;
    target_id: string;
    reason: string;
    reporter_id: string;
    ip_address?: string;
  }): Promise<{
    actions: string[];
    autoHidden: boolean;
    signalScore: number;
  }> {
    try {
      const actions: string[] = [];
      let autoHidden = false;
      let signalScore = 0;

      // Check for duplicate reports
      const duplicateResult = await this.checkDuplicateReports(reportData);
      if (duplicateResult.isDuplicate) {
        actions.push('duplicate_report_detected');
        
        if (duplicateResult.count >= 3) {
          actions.push('auto_hide_pending_review');
          autoHidden = true;
        }
      }

      // Check for severe content auto-hide
      if (this.isSevereViolation(reportData.reason)) {
        const severeResult = await this.checkSevereViolations(reportData);
        if (severeResult.count >= 2) {
          actions.push('auto_hide_severe_content');
          autoHidden = true;
        }
      }

      // Check report rate limiting
      const rateLimitResult = await this.checkReportRateLimit(reportData);
      if (rateLimitResult.exceeded) {
        actions.push('rate_limit_exceeded');
      }

      // Update abuse signal score
      signalScore = await this.updateAbuseSignalScore(reportData);

      // Log safety incident if needed
      if (actions.length > 0 || signalScore > 50) {
        await this.logSafetyIncident({
          type: 'report_processing',
          severity: signalScore > 80 ? 'high' : signalScore > 50 ? 'medium' : 'low',
          description: `Safety automation triggered: ${actions.join(', ')}`,
          userId: reportData.reporter_id,
          contentId: reportData.target_id,
          status: 'open',
          evidence: { actions, signalScore, reportData }
        });
      }

      return { actions, autoHidden, signalScore };
    } catch (error) {
      console.error('Error processing report for safety automation:', error);
      return { actions: [], autoHidden: false, signalScore: 0 };
    }
  }

  // Check for duplicate reports
  private static async checkDuplicateReports(reportData: {
    target_type: string;
    target_id: string;
  }): Promise<{ isDuplicate: boolean; count: number }> {
    try {
      const { data, error } = await supabaseServer
        .from('content_reports')
        .select('id')
        .eq('target_type', reportData.target_type)
        .eq('target_id', reportData.target_id)
        .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString()); // Last hour

      if (error) {
        console.error('Error checking duplicate reports:', error);
        return { isDuplicate: false, count: 0 };
      }

      return {
        isDuplicate: (data?.length || 0) > 0,
        count: data?.length || 0
      };
    } catch (error) {
      console.error('Error checking duplicate reports:', error);
      return { isDuplicate: false, count: 0 };
    }
  }

  // Check for severe violations
  private static async checkSevereViolations(reportData: {
    target_type: string;
    target_id: string;
  }): Promise<{ count: number }> {
    try {
      const severeReasons = ['violence', 'hate_speech', 'harassment', 'nudity'];
      
      const { data, error } = await supabaseServer
        .from('content_reports')
        .select('id')
        .eq('target_type', reportData.target_type)
        .eq('target_id', reportData.target_id)
        .in('reason', severeReasons)
        .gte('created_at', new Date(Date.now() - 30 * 60 * 1000).toISOString()); // Last 30 minutes

      if (error) {
        console.error('Error checking severe violations:', error);
        return { count: 0 };
      }

      return { count: data?.length || 0 };
    } catch (error) {
      console.error('Error checking severe violations:', error);
      return { count: 0 };
    }
  }

  // Check report rate limiting
  private static async checkReportRateLimit(reportData: {
    reporter_id: string;
    ip_address?: string;
  }): Promise<{ exceeded: boolean; count: number }> {
    try {
      const timeWindow = 24 * 60 * 60 * 1000; // 24 hours
      const threshold = 10; // 10 reports per day

      let query = supabaseServer
        .from('content_reports')
        .select('id')
        .eq('reporter_id', reportData.reporter_id)
        .gte('created_at', new Date(Date.now() - timeWindow).toISOString());

      // Also check by IP if available
      if (reportData.ip_address) {
        query = query.or(`reporter_id.eq.${reportData.reporter_id},ip_address.eq.${reportData.ip_address}`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error checking report rate limit:', error);
        return { exceeded: false, count: 0 };
      }

      const count = data?.length || 0;
      return { exceeded: count >= threshold, count };
    } catch (error) {
      console.error('Error checking report rate limit:', error);
      return { exceeded: false, count: 0 };
    }
  }

  // Update abuse signal score
  private static async updateAbuseSignalScore(reportData: {
    reporter_id: string;
    reason: string;
  }): Promise<number> {
    try {
      // Get user's recent reports and violations
      const { data: reports, error: reportsError } = await supabaseServer
        .from('content_reports')
        .select('reason, created_at')
        .eq('reporter_id', reportData.reporter_id)
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()); // Last 7 days

      if (reportsError) {
        console.error('Error fetching user reports:', reportsError);
        return 0;
      }

      // Calculate signal score based on report patterns
      let signalScore = 0;
      const reportCount = reports?.length || 0;
      
      // Base score from report count
      signalScore += Math.min(reportCount * 5, 50);
      
      // Penalty for false reports (reports that were dismissed)
      const { data: dismissedReports, error: dismissedError } = await supabaseServer
        .from('content_reports')
        .select('id')
        .eq('reporter_id', reportData.reporter_id)
        .eq('status', 'dismissed')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      if (!dismissedError && dismissedReports) {
        const falseReportRate = dismissedReports.length / Math.max(reportCount, 1);
        signalScore += falseReportRate * 30; // Up to 30 points for false reports
      }

      // Penalty for severe violation reports
      const severeReasons = ['violence', 'hate_speech', 'harassment'];
      const severeReports = reports?.filter(r => severeReasons.includes(r.reason)).length || 0;
      signalScore += severeReports * 10;

      // Store or update signal score
      await this.storeAbuseSignalScore(reportData.reporter_id, signalScore);

      return Math.min(signalScore, 100);
    } catch (error) {
      console.error('Error updating abuse signal score:', error);
      return 0;
    }
  }

  // Store abuse signal score
  private static async storeAbuseSignalScore(userId: string, score: number): Promise<void> {
    try {
      const { error } = await supabaseServer
        .from('user_safety_settings')
        .upsert({
          user_id: userId,
          abuse_signal_score: score,
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Error storing abuse signal score:', error);
      }
    } catch (error) {
      console.error('Error storing abuse signal score:', error);
    }
  }

  // Log safety incident
  private static async logSafetyIncident(incident: Omit<SafetyIncident, 'id' | 'created_at'>): Promise<string> {
    try {
      const { data, error } = await supabaseServer
        .from('safety_incidents')
        .insert({
          incident_type: incident.type,
          severity: incident.severity,
          description: incident.description,
          user_id: incident.userId,
          content_id: incident.contentId,
          evidence: incident.evidence,
          status: incident.status
        })
        .select('id')
        .single();

      if (error) {
        console.error('Error logging safety incident:', error);
        throw error;
      }

      return data.id;
    } catch (error) {
      console.error('Error logging safety incident:', error);
      throw error;
    }
  }

  // Check if violation is severe
  private static isSevereViolation(reason: string): boolean {
    const severeReasons = ['violence', 'hate_speech', 'harassment', 'nudity'];
    return severeReasons.includes(reason);
  }

  // Get user abuse detection data
  static async getUserAbuseDetection(userId: string): Promise<AbuseDetection | null> {
    try {
      const { data, error } = await supabaseServer
        .from('user_safety_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // User not found
        }
        throw error;
      }

      // Get recent violations
      const { data: violations, error: violationsError } = await supabaseServer
        .from('content_reports')
        .select('reason, created_at')
        .eq('reporter_id', userId)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()); // Last 30 days

      if (violationsError) {
        console.error('Error fetching violations:', violationsError);
      }

      return {
        userId,
        ipAddress: '', // Would need to be tracked separately
        signalScore: data.abuse_signal_score || 0,
        violations: violations?.map(v => v.reason) || [],
        lastViolation: violations?.[0]?.created_at || '',
        isBlocked: data.is_blocked || false,
        blockReason: data.block_reason,
        blockExpires: data.block_expires
      };
    } catch (error) {
      console.error('Error getting user abuse detection:', error);
      return null;
    }
  }

  // Block user for abuse
  static async blockUser(userId: string, reason: string, duration?: number): Promise<boolean> {
    try {
      const blockExpires = duration ? 
        new Date(Date.now() + duration * 60 * 60 * 1000).toISOString() : 
        null;

      const { error } = await supabaseServer
        .from('user_safety_settings')
        .upsert({
          user_id: userId,
          is_blocked: true,
          block_reason: reason,
          block_expires: blockExpires,
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Error blocking user:', error);
        return false;
      }

      // Log safety incident
      await this.logSafetyIncident({
        type: 'user_blocked',
        severity: 'high',
        description: `User blocked for abuse: ${reason}`,
        userId,
        status: 'open',
        evidence: { reason, duration, blockExpires }
      });

      return true;
    } catch (error) {
      console.error('Error blocking user:', error);
      return false;
    }
  }

  // Unblock user
  static async unblockUser(userId: string): Promise<boolean> {
    try {
      const { error } = await supabaseServer
        .from('user_safety_settings')
        .upsert({
          user_id: userId,
          is_blocked: false,
          block_reason: null,
          block_expires: null,
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Error unblocking user:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error unblocking user:', error);
      return false;
    }
  }

  // Get safety statistics
  static async getSafetyStatistics(): Promise<{
    totalIncidents: number;
    incidentsBySeverity: Record<string, number>;
    blockedUsers: number;
    autoHiddenContent: number;
    averageSignalScore: number;
  }> {
    try {
      // Get total incidents
      const { data: incidents, error: incidentsError } = await supabaseServer
        .from('safety_incidents')
        .select('severity');

      if (incidentsError) {
        console.error('Error fetching incidents:', incidentsError);
      }

      // Get blocked users count
      const { data: blockedUsers, error: blockedError } = await supabaseServer
        .from('user_safety_settings')
        .select('user_id')
        .eq('is_blocked', true);

      if (blockedError) {
        console.error('Error fetching blocked users:', blockedError);
      }

      // Get auto-hidden content count
      const { data: autoHidden, error: autoHiddenError } = await supabaseServer
        .from('content_reports')
        .select('id')
        .eq('action_taken', 'auto_hide');

      if (autoHiddenError) {
        console.error('Error fetching auto-hidden content:', autoHiddenError);
      }

      // Calculate incidents by severity
      const incidentsBySeverity: Record<string, number> = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0
      };

      incidents?.forEach(incident => {
        incidentsBySeverity[incident.severity] = (incidentsBySeverity[incident.severity] || 0) + 1;
      });

      // Calculate average signal score
      const { data: signalScores, error: signalError } = await supabaseServer
        .from('user_safety_settings')
        .select('abuse_signal_score')
        .not('abuse_signal_score', 'is', null);

      if (signalError) {
        console.error('Error fetching signal scores:', signalError);
      }

      const averageSignalScore = signalScores?.length > 0 ?
        signalScores.reduce((sum, score) => sum + (score.abuse_signal_score || 0), 0) / signalScores.length :
        0;

      return {
        totalIncidents: incidents?.length || 0,
        incidentsBySeverity,
        blockedUsers: blockedUsers?.length || 0,
        autoHiddenContent: autoHidden?.length || 0,
        averageSignalScore
      };
    } catch (error) {
      console.error('Error getting safety statistics:', error);
      return {
        totalIncidents: 0,
        incidentsBySeverity: {},
        blockedUsers: 0,
        autoHiddenContent: 0,
        averageSignalScore: 0
      };
    }
  }

  // Get all safety rules
  static getAllSafetyRules(): SafetyRule[] {
    return [...this.SAFETY_RULES];
  }

  // Update safety rule
  static updateSafetyRule(ruleId: string, updates: Partial<SafetyRule>): boolean {
    const ruleIndex = this.SAFETY_RULES.findIndex(rule => rule.id === ruleId);
    if (ruleIndex === -1) return false;

    this.SAFETY_RULES[ruleIndex] = {
      ...this.SAFETY_RULES[ruleIndex],
      ...updates,
      updated_at: new Date().toISOString()
    };
    return true;
  }

  // Add custom safety rule
  static addSafetyRule(rule: Omit<SafetyRule, 'id' | 'created_at' | 'updated_at'>): SafetyRule {
    const newRule: SafetyRule = {
      ...rule,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.SAFETY_RULES.push(newRule);
    return newRule;
  }
}
