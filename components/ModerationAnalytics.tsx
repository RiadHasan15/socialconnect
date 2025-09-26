/**
 * Moderation Analytics Component
 * Provides comprehensive analytics for the reporting & moderation system
 * Created: January 3, 2025
 */

import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  PieChart, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Users, 
  Download,
  RefreshCw,
  Calendar
} from 'lucide-react';
import { Button } from './Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { ReportAnalyticsService } from '../helpers/reportAnalyticsService';
import styles from './ModerationAnalytics.module.css';

interface AnalyticsData {
  totalReports: number;
  resolvedReports: number;
  pendingReports: number;
  averageResolutionTime: number;
  actionRates: {
    approved: number;
    removed: number;
    warned: number;
    banned: number;
  };
  reportTrends: Array<{
    date: string;
    count: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  moderatorStats: Array<{
    moderatorId: string;
    moderatorName: string;
    actionsCount: number;
    averageTime: number;
  }>;
  qualityMetrics: {
    falsePositiveRate: number;
    timeToFirstReview: number;
    reporterSatisfaction: number;
  };
}

export const ModerationAnalytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Convert timeRange to date range
      const now = new Date();
      const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
      const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      
      const dateRange = {
        start: startDate.toISOString(),
        end: now.toISOString()
      };
      
      const data = await ReportAnalyticsService.getReportAnalytics(dateRange);
      const kpis = await ReportAnalyticsService.getReportKPIs();
      
      // Calculate additional metrics from the data
      const resolvedCount = Object.values(data.reportsByStatus)
        .reduce((sum, count) => sum + count, 0) - (data.reportsByStatus['pending'] || 0);
      
      const pendingCount = data.reportsByStatus['pending'] || 0;
      
      // Transform action rates to match interface
      const transformedActionRates = {
        approved: data.actionRates['approved'] || data.actionRates['content_approved'] || 0,
        removed: data.actionRates['removed'] || data.actionRates['content_removed'] || 0,
        warned: data.actionRates['warned'] || data.actionRates['user_warned'] || 0,
        banned: data.actionRates['banned'] || data.actionRates['user_banned'] || 0
      };
      
      // Transform category breakdown
      const categoryBreakdown = data.topReportReasons.map(reason => ({
        category: reason.reason,
        count: reason.count,
        percentage: reason.percentage
      }));
      
      // Transform trends data
      const reportTrends = data.reportTrends.map(trend => ({
        date: trend.period,
        count: trend.count
      }));
      
      setAnalytics({
        totalReports: data.totalReports,
        resolvedReports: resolvedCount,
        pendingReports: pendingCount,
        averageResolutionTime: data.averageResolutionTime,
        actionRates: transformedActionRates,
        reportTrends,
        categoryBreakdown,
        moderatorStats: [], // Not available in current service
        qualityMetrics: {
          falsePositiveRate: data.falsePositiveRate,
          timeToFirstReview: data.timeToFirstReview,
          reporterSatisfaction: 0.85 // Default placeholder
        }
      });
    } catch (err) {
      console.error('Error loading analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportData = async () => {
    try {
      await ReportAnalyticsService.exportAnalyticsToCSV();
    } catch (err) {
      console.error('Error exporting data:', err);
    }
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(1)}%`;
  };

  const formatTime = (hours: number): string => {
    if (hours < 1) {
      return `${Math.round(hours * 60)}m`;
    }
    return `${hours.toFixed(1)}h`;
  };

  if (loading && !analytics) {
    return (
      <div className={styles.analyticsContainer}>
        <div className={styles.header}>
          <Skeleton className={styles.titleSkeleton} />
          <Skeleton className={styles.controlsSkeleton} />
        </div>
        <div className={styles.metricsGrid}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className={styles.metricSkeleton} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className={styles.errorCard}>
        <CardContent className={styles.errorContent}>
          <AlertTriangle className={styles.errorIcon} />
          <h3>Error Loading Analytics</h3>
          <p>{error}</p>
          <Button onClick={loadAnalytics} variant="outline">
            <RefreshCw size={16} />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) return null;

  return (
    <div className={styles.analyticsContainer}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h2 className={styles.title}>Moderation Analytics</h2>
          <p className={styles.subtitle}>
            Comprehensive insights into the reporting and moderation system
          </p>
        </div>
        <div className={styles.controls}>
          <div className={styles.timeRangeSelector}>
            <Button
              variant={timeRange === '7d' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('7d')}
            >
              7 Days
            </Button>
            <Button
              variant={timeRange === '30d' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('30d')}
            >
              30 Days
            </Button>
            <Button
              variant={timeRange === '90d' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('90d')}
            >
              90 Days
            </Button>
          </div>
          <Button onClick={handleExportData} variant="outline">
            <Download size={16} />
            Export Data
          </Button>
          <Button onClick={loadAnalytics} variant="outline">
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className={styles.metricsGrid}>
        <Card className={styles.metricCard}>
          <CardContent className={styles.metricContent}>
            <div className={styles.metricIcon}>
              <AlertTriangle size={20} />
            </div>
            <div className={styles.metricInfo}>
              <div className={styles.metricValue}>{analytics.totalReports}</div>
              <div className={styles.metricLabel}>Total Reports</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.metricCard}>
          <CardContent className={styles.metricContent}>
            <div className={styles.metricIcon}>
              <CheckCircle size={20} />
            </div>
            <div className={styles.metricInfo}>
              <div className={styles.metricValue}>{analytics.resolvedReports}</div>
              <div className={styles.metricLabel}>Resolved</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.metricCard}>
          <CardContent className={styles.metricContent}>
            <div className={styles.metricIcon}>
              <Clock size={20} />
            </div>
            <div className={styles.metricInfo}>
              <div className={styles.metricValue}>
                {formatTime(analytics.averageResolutionTime)}
              </div>
              <div className={styles.metricLabel}>Avg Resolution</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.metricCard}>
          <CardContent className={styles.metricContent}>
            <div className={styles.metricIcon}>
              <TrendingUp size={20} />
            </div>
            <div className={styles.metricInfo}>
              <div className={styles.metricValue}>
                {formatPercentage(analytics.qualityMetrics.falsePositiveRate)}
              </div>
              <div className={styles.metricLabel}>False Positive Rate</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.metricCard}>
          <CardContent className={styles.metricContent}>
            <div className={styles.metricIcon}>
              <Clock size={20} />
            </div>
            <div className={styles.metricInfo}>
              <div className={styles.metricValue}>
                {formatTime(analytics.qualityMetrics.timeToFirstReview)}
              </div>
              <div className={styles.metricLabel}>Time to First Review</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.metricCard}>
          <CardContent className={styles.metricContent}>
            <div className={styles.metricIcon}>
              <Users size={20} />
            </div>
            <div className={styles.metricInfo}>
              <div className={styles.metricValue}>{analytics.pendingReports}</div>
              <div className={styles.metricLabel}>Pending Review</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Rates Breakdown */}
      <div className={styles.chartsSection}>
        <Card className={styles.chartCard}>
          <CardHeader>
            <CardTitle>Action Rates</CardTitle>
            <CardDescription>Distribution of moderation actions taken</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.actionRates}>
              <div className={styles.actionRate}>
                <Badge variant="default" className={styles.approvedBadge}>
                  Approved: {formatPercentage(analytics.actionRates.approved)}
                </Badge>
              </div>
              <div className={styles.actionRate}>
                <Badge variant="destructive" className={styles.removedBadge}>
                  Removed: {formatPercentage(analytics.actionRates.removed)}
                </Badge>
              </div>
              <div className={styles.actionRate}>
                <Badge variant="secondary" className={styles.warnedBadge}>
                  Warned: {formatPercentage(analytics.actionRates.warned)}
                </Badge>
              </div>
              <div className={styles.actionRate}>
                <Badge variant="outline" className={styles.bannedBadge}>
                  Banned: {formatPercentage(analytics.actionRates.banned)}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.chartCard}>
          <CardHeader>
            <CardTitle>Report Categories</CardTitle>
            <CardDescription>Most common report types</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.categoryBreakdown}>
              {analytics.categoryBreakdown.slice(0, 5).map((category, index) => (
                <div key={category.category} className={styles.categoryItem}>
                  <div className={styles.categoryInfo}>
                    <span className={styles.categoryName}>{category.category}</span>
                    <span className={styles.categoryCount}>{category.count} reports</span>
                  </div>
                  <div className={styles.categoryBar}>
                    <div 
                      className={styles.categoryProgress}
                      style={{ width: `${category.percentage}%` }}
                    />
                  </div>
                  <span className={styles.categoryPercentage}>
                    {formatPercentage(category.percentage / 100)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Moderator Performance */}
      {analytics.moderatorStats.length > 0 && (
        <Card className={styles.moderatorCard}>
          <CardHeader>
            <CardTitle>Moderator Performance</CardTitle>
            <CardDescription>Performance metrics for moderation team</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.moderatorList}>
              {analytics.moderatorStats.map((moderator) => (
                <div key={moderator.moderatorId} className={styles.moderatorItem}>
                  <div className={styles.moderatorInfo}>
                    <span className={styles.moderatorName}>
                      {moderator.moderatorName || 'Unknown Moderator'}
                    </span>
                    <span className={styles.moderatorActions}>
                      {moderator.actionsCount} actions
                    </span>
                  </div>
                  <div className={styles.moderatorTime}>
                    <span>Avg: {formatTime(moderator.averageTime)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
