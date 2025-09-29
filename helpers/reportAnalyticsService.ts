/**
 * Report Analytics Service
 * Provides analytics and quality metrics for the reporting system
 * Created: September 26, 2025
 */

import supabase from '../utils/supabase/client';

export interface ReportAnalytics {
  totalReports: number;
  reportsByStatus: Record<string, number>;
  reportsByReason: Record<string, number>;
  averageResolutionTime: number; // in hours
  falsePositiveRate: number;
  actionRates: Record<string, number>;
  timeToFirstReview: number; // in hours
  reportTrends: {
    period: string;
    count: number;
  }[];
  topReportReasons: {
    reason: string;
    count: number;
    percentage: number;
  }[];
}

export interface ReportKPIs {
  timeToFirstReview: number;
  averageResolutionTime: number;
  actionRate: number;
  falsePositiveRate: number;
  reportVolume: number;
  moderatorWorkload: number;
}

export class ReportAnalyticsService {
  /**
   * Get comprehensive report analytics for admin dashboard
   */
  static async getReportAnalytics(dateRange?: { start: string; end: string }): Promise<ReportAnalytics> {
    try {
      let reportsQuery = supabase
        .from('content_reports')
        .select('*');

      if (dateRange) {
        reportsQuery = reportsQuery
          .gte('created_at', dateRange.start)
          .lte('created_at', dateRange.end);
      }

      const { data: reports, error } = await reportsQuery;

      if (error || !reports) {
        throw new Error('Failed to fetch reports data');
      }

      // Get report actions
      const { data: actions } = await supabase
  .from('report_actions' as any)
  .select('id, report_id, action_type, moderator_id, created_at, notes');

      return this.calculateAnalytics(reports, actions || []);
    } catch (error) {
      console.error('Error fetching report analytics:', error);
      return this.getDefaultAnalytics();
    }
  }

  /**
   * Get key performance indicators for reporting system
   */
  static async getReportKPIs(): Promise<ReportKPIs> {
    try {
      const analytics = await this.getReportAnalytics({
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end: new Date().toISOString()
      });

      return {
        timeToFirstReview: analytics.timeToFirstReview,
        averageResolutionTime: analytics.averageResolutionTime,
        actionRate: this.calculateActionRate(analytics),
        falsePositiveRate: analytics.falsePositiveRate,
        reportVolume: analytics.totalReports,
        moderatorWorkload: this.calculateModeratorWorkload(analytics)
      };
    } catch (error) {
      console.error('Error calculating KPIs:', error);
      return {
        timeToFirstReview: 0,
        averageResolutionTime: 0,
        actionRate: 0,
        falsePositiveRate: 0,
        reportVolume: 0,
        moderatorWorkload: 0
      };
    }
  }

  /**
   * Get report statistics for the admin statistics table
   */
  static async updateReportStatistics(): Promise<void> {
    try {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      const analytics = await this.getReportAnalytics({
        start: todayStr,
        end: new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString()
      });

      // Update or insert today's statistics
      await (supabase as any)
        .from('report_statistics')
        .upsert({
          date: todayStr,
          total_reports: analytics.totalReports,
          reports_by_type: this.formatReportsByType(analytics),
          reports_by_reason: analytics.reportsByReason,
          reports_by_status: analytics.reportsByStatus,
          average_resolution_time: Math.round(analytics.averageResolutionTime * 60) // Convert to minutes
        });
      
    } catch (error) {
      console.error('Error updating report statistics:', error);
    }
  }

  /**
   * Calculate comprehensive analytics from raw data
   */
  private static calculateAnalytics(reports: any[], actions: any[]): ReportAnalytics {
    const totalReports = reports.length;

    // Group reports by status
    const reportsByStatus = reports.reduce((acc, report) => {
      acc[report.status] = (acc[report.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group reports by reason
    const reportsByReason = reports.reduce((acc, report) => {
      acc[report.reason] = (acc[report.reason] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate average resolution time
    const resolvedReports = reports.filter(r => r.status !== 'pending');
    const averageResolutionTime = this.calculateAverageResolutionTime(resolvedReports);

    // Calculate false positive rate (dismissed reports / total resolved)
    const dismissedCount = reportsByStatus.dismissed || 0;
    const falsePositiveRate = resolvedReports.length > 0 ? (dismissedCount / resolvedReports.length) * 100 : 0;

    // Calculate action rates
    const actionRates = actions.reduce((acc, action) => {
      acc[action.action_type] = (acc[action.action_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate time to first review
    const timeToFirstReview = this.calculateTimeToFirstReview(reports, actions);

    // Generate report trends (last 7 days)
    const reportTrends = this.generateReportTrends(reports);

    // Get top report reasons
    const topReportReasons = this.getTopReportReasons(reportsByReason, totalReports);

    return {
      totalReports,
      reportsByStatus,
      reportsByReason,
      averageResolutionTime,
      falsePositiveRate,
      actionRates,
      timeToFirstReview,
      reportTrends,
      topReportReasons
    };
  }

  /**
   * Calculate average resolution time in hours
   */
  private static calculateAverageResolutionTime(resolvedReports: any[]): number {
    if (resolvedReports.length === 0) return 0;

    const totalTime = resolvedReports.reduce((total, report) => {
      if (report.reviewed_at) {
        const createdAt = new Date(report.created_at);
        const reviewedAt = new Date(report.reviewed_at);
        const timeDiff = reviewedAt.getTime() - createdAt.getTime();
        return total + (timeDiff / (1000 * 60 * 60)); // Convert to hours
      }
      return total;
    }, 0);

    return totalTime / resolvedReports.length;
  }

  /**
   * Calculate time to first review in hours
   */
  private static calculateTimeToFirstReview(reports: any[], actions: any[]): number {
    const reviewedReports = reports.filter(r => r.status !== 'pending');
    if (reviewedReports.length === 0) return 0;

    const totalTime = reviewedReports.reduce((total, report) => {
      const firstAction = actions
        .filter(a => a.report_id === report.id)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0];

      if (firstAction) {
        const createdAt = new Date(report.created_at);
        const firstActionAt = new Date(firstAction.created_at);
        const timeDiff = firstActionAt.getTime() - createdAt.getTime();
        return total + (timeDiff / (1000 * 60 * 60)); // Convert to hours
      }
      return total;
    }, 0);

    return totalTime / reviewedReports.length;
  }

  /**
   * Generate report trends for the last 7 days
   */
  private static generateReportTrends(reports: any[]): { period: string; count: number }[] {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(date => ({
      period: date,
      count: reports.filter(r => r.created_at.startsWith(date)).length
    }));
  }

  /**
   * Get top report reasons with percentages
   */
  private static getTopReportReasons(reportsByReason: Record<string, number>, totalReports: number) {
    return Object.entries(reportsByReason)
      .map(([reason, count]) => ({
        reason,
        count,
        percentage: Math.round((count / totalReports) * 100)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }

  /**
   * Calculate action rate (percentage of reports that resulted in action)
   */
  private static calculateActionRate(analytics: ReportAnalytics): number {
    const actionableStatuses = ['actioned', 'resolved'];
    const actionedReports = actionableStatuses.reduce((sum, status) => 
      sum + (analytics.reportsByStatus[status] || 0), 0
    );
    
    return analytics.totalReports > 0 ? (actionedReports / analytics.totalReports) * 100 : 0;
  }

  /**
   * Calculate moderator workload (reports per day)
   */
  private static calculateModeratorWorkload(analytics: ReportAnalytics): number {
    return Math.round(analytics.totalReports / 30); // Reports per day over 30-day period
  }

  /**
   * Format reports by type for database storage
   */
  private static formatReportsByType(analytics: ReportAnalytics): Record<string, number> {
    // Map content types from report data
    return {
      post: analytics.reportsByReason.inappropriate_content || 0,
      comment: analytics.reportsByReason.harassment || 0,
      message: analytics.reportsByReason.spam || 0,
      profile: analytics.reportsByReason.impersonation || 0
    };
  }

  /**
   * Get default analytics structure when data is unavailable
   */
  private static getDefaultAnalytics(): ReportAnalytics {
    return {
      totalReports: 0,
      reportsByStatus: {},
      reportsByReason: {},
      averageResolutionTime: 0,
      falsePositiveRate: 0,
      actionRates: {},
      timeToFirstReview: 0,
      reportTrends: [],
      topReportReasons: []
    };
  }

  /**
   * Export analytics data to CSV format
   */
  static async exportAnalyticsToCSV(dateRange?: { start: string; end: string }): Promise<string> {
    try {
      const analytics = await this.getReportAnalytics(dateRange);
      
      const csvData = [
        ['Metric', 'Value'],
        ['Total Reports', analytics.totalReports.toString()],
        ['Average Resolution Time (hours)', analytics.averageResolutionTime.toFixed(2)],
        ['False Positive Rate (%)', analytics.falsePositiveRate.toFixed(2)],
        ['Time to First Review (hours)', analytics.timeToFirstReview.toFixed(2)],
        ...Object.entries(analytics.reportsByStatus).map(([status, count]) => 
          [`Reports - ${status}`, count.toString()]
        ),
        ...Object.entries(analytics.reportsByReason).map(([reason, count]) => 
          [`Reason - ${reason}`, count.toString()]
        )
      ];

      return csvData.map(row => row.join(',')).join('\n');
    } catch (error) {
      console.error('Error exporting analytics to CSV:', error);
      return 'Error exporting data';
    }
  }
}