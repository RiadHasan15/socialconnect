/**
 * Content Moderation Component
 * Comprehensive content moderation interface for admins
 * Created: January 3, 2025
 */

import React, { useState } from 'react';
import { 
  FileWarning, 
  Eye, 
  X, 
  Check, 
  AlertTriangle, 
  Clock, 
  User, 
  MessageSquare,
  Shield,
  Ban,
  RefreshCw
} from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Alert, AlertDescription } from './Alert';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Skeleton } from './Skeleton';
import { useModerationQueue, useModerationActions, useModerationStats } from '../helpers/useContentModeration';
import { ContentReport } from '../helpers/contentModerationService';
import { ModerationAnalytics } from './ModerationAnalytics';
import styles from './ContentModeration.module.css';

interface ModerationItemProps {
  report: ContentReport;
  onResolve: (reportId: string, action: string, reason?: string) => Promise<void>;
  loading?: boolean;
}

const ModerationItem: React.FC<ModerationItemProps> = ({ report, onResolve, loading = false }) => {
  const [showActions, setShowActions] = useState(false);
  const [actionReason, setActionReason] = useState('');

  const handleAction = async (action: string) => {
    await onResolve(report.report_id, action, actionReason || undefined);
    setShowActions(false);
    setActionReason('');
  };

  const getReasonLabel = (reason: string): string => {
    const reasonMap: { [key: string]: string } = {
      'inappropriate_content': 'Inappropriate Content',
      'spam': 'Spam',
      'harassment': 'Harassment',
      'hate_speech': 'Hate Speech',
      'violence': 'Violence',
      'copyright_infringement': 'Copyright Infringement',
      'fake_news': 'Fake News',
      'adult_content': 'Adult Content',
      'other': 'Other'
    };
    return reasonMap[reason] || reason;
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'outline';
      case 'under_review':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const formatTimeAgo = (hoursAgo?: number): string => {
    if (!hoursAgo) return 'Unknown';
    if (hoursAgo < 1) return 'Just now';
    if (hoursAgo < 24) return `${Math.floor(hoursAgo)} hours ago`;
    const days = Math.floor(hoursAgo / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  return (
    <Card className={styles.moderationItem}>
      <CardContent className={styles.itemContent}>
        <div className={styles.itemHeader}>
          <div className={styles.itemInfo}>
            <div className={styles.postInfo}>
              <h4 className={styles.postTitle}>Post #{report.post_id.slice(-8)}</h4>
              <Badge variant={getStatusBadgeVariant(report.status)}>
                {report.status.replace('_', ' ').toUpperCase()}
              </Badge>
            </div>
            <div className={styles.timeInfo}>
              <Clock size={14} />
              <span>{formatTimeAgo(report.hours_ago)}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowActions(!showActions)}
            disabled={loading}
          >
            <Eye size={14} />
            {showActions ? 'Hide Actions' : 'Review'}
          </Button>
        </div>

        <div className={styles.itemDetails}>
          <div className={styles.contentSection}>
            <div className={styles.contentHeader}>
              <MessageSquare size={16} />
              <span>Post Content</span>
            </div>
            <div className={styles.postContent}>
              {report.post_content.length > 200 
                ? `${report.post_content.substring(0, 200)}...` 
                : report.post_content
              }
            </div>
          </div>

          <div className={styles.userSection}>
            <div className={styles.userInfo}>
              <div className={styles.userHeader}>
                <User size={16} />
                <span>Author</span>
              </div>
              <div className={styles.userDetails}>
                <Avatar className={styles.userAvatar}>
                  <AvatarFallback>
                    {report.post_author_display_name?.charAt(0) || report.post_author_username?.charAt(0) || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className={styles.userText}>
                  <span className={styles.displayName}>
                    {report.post_author_display_name || 'Unknown User'}
                  </span>
                  <span className={styles.username}>@{report.post_author_username}</span>
                </div>
              </div>
            </div>

            <div className={styles.reporterInfo}>
              <div className={styles.reporterHeader}>
                <AlertTriangle size={16} />
                <span>Reported By</span>
              </div>
              <div className={styles.reporterDetails}>
                <Avatar className={styles.reporterAvatar}>
                  <AvatarFallback>
                    {report.reported_by_username?.charAt(0) || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className={styles.reporterText}>
                  <span className={styles.username}>@{report.reported_by_username}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.reportSection}>
            <div className={styles.reportHeader}>
              <FileWarning size={16} />
              <span>Report Details</span>
            </div>
            <div className={styles.reportDetails}>
              <div className={styles.reportReason}>
                <strong>Reason:</strong> {getReasonLabel(report.report_reason)}
              </div>
              {report.report_description && (
                <div className={styles.reportDescription}>
                  <strong>Description:</strong> {report.report_description}
                </div>
              )}
            </div>
          </div>
        </div>

        {showActions && (
          <div className={styles.actionsSection}>
            <div className={styles.actionHeader}>
              <Shield size={16} />
              <span>Moderation Actions</span>
            </div>
            
            <div className={styles.actionReason}>
              <label className={styles.reasonLabel}>Action Reason (Optional):</label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Enter reason for this action..."
                className={styles.reasonInput}
                rows={2}
              />
            </div>

            <div className={styles.actionButtons}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction('content_approved')}
                disabled={loading}
                className={styles.approveButton}
              >
                <Check size={14} />
                Approve Content
              </Button>
              
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleAction('content_removed')}
                disabled={loading}
                className={styles.removeButton}
              >
                <X size={14} />
                Remove Content
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction('user_warned')}
                disabled={loading}
                className={styles.warnButton}
              >
                <AlertTriangle size={14} />
                Warn User
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction('report_dismissed')}
                disabled={loading}
                className={styles.dismissButton}
              >
                <X size={14} />
                Dismiss Report
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const ContentModeration: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'queue' | 'analytics'>('queue');
  const { reports, total, loading, error, refetch } = useModerationQueue(50, 0);
  const { stats, loading: statsLoading } = useModerationStats();
  const { resolveReport, loading: actionLoading } = useModerationActions();

  const handleResolveReport = async (reportId: string, action: string, reason?: string) => {
    const result = await resolveReport(reportId, action as any, reason);
    if (result.success) {
      // Refresh the queue
      refetch();
    }
  };

  if (loading && reports.length === 0) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingHeader}>
          <Skeleton className={styles.titleSkeleton} />
          <Skeleton className={styles.subtitleSkeleton} />
        </div>
        <div className={styles.loadingStats}>
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className={styles.statSkeleton} />
          ))}
        </div>
        <div className={styles.loadingReports}>
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className={styles.reportSkeleton} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.moderationContainer}>
      <div className={styles.moderationHeader}>
        <div className={styles.headerInfo}>
          <Shield size={24} className={styles.headerIcon} />
          <div>
            <h2 className={styles.headerTitle}>Content Moderation Center</h2>
            <p className={styles.headerDescription}>
              Manage reports, review content, and monitor system analytics
            </p>
          </div>
        </div>
        
        <div className={styles.headerActions}>
          <Button
            variant="outline"
            onClick={refetch}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className={styles.tabNavigation}>
        <Button
          variant={activeTab === 'queue' ? 'primary' : 'ghost'}
          onClick={() => setActiveTab('queue')}
          className={styles.tabButton}
        >
          <FileWarning size={16} />
          Moderation Queue
          {stats && stats.pendingReports > 0 && (
            <Badge variant="destructive" className={styles.tabBadge}>
              {stats.pendingReports}
            </Badge>
          )}
        </Button>
        <Button
          variant={activeTab === 'analytics' ? 'primary' : 'ghost'}
          onClick={() => setActiveTab('analytics')}
          className={styles.tabButton}
        >
          <MessageSquare size={16} />
          Analytics & Insights
        </Button>
      </div>

      {/* Tab Content */}
      {activeTab === 'queue' ? (
        <div className={styles.queueTabContent}>
          {error && (
            <Alert className={styles.alert}>
              <AlertTriangle size={16} />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Stats Cards */}
          {stats && (
        <div className={styles.statsGrid}>
          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <FileWarning size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.pendingReports}</div>
                <div className={styles.statLabel}>Pending Reports</div>
              </div>
            </CardContent>
          </Card>

          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <Check size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.resolvedReports}</div>
                <div className={styles.statLabel}>Resolved</div>
              </div>
            </CardContent>
          </Card>

          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <Clock size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.reportsThisWeek}</div>
                <div className={styles.statLabel}>This Week</div>
              </div>
            </CardContent>
          </Card>

          <Card className={styles.statCard}>
            <CardContent className={styles.statContent}>
              <div className={styles.statIcon}>
                <RefreshCw size={20} />
              </div>
              <div className={styles.statInfo}>
                <div className={styles.statValue}>{stats.averageResolutionTime.toFixed(1)}h</div>
                <div className={styles.statLabel}>Avg. Resolution</div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reports List */}
      <div className={styles.reportsList}>
        {reports.length === 0 ? (
          <Card className={styles.emptyState}>
            <CardContent className={styles.emptyContent}>
              <FileWarning size={48} className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No Reports to Review</h3>
              <p className={styles.emptyDescription}>
                All caught up! No pending content reports at the moment.
              </p>
            </CardContent>
          </Card>
        ) : (
          reports.map(report => (
            <ModerationItem
              key={report.report_id}
              report={report}
              onResolve={handleResolveReport}
              loading={actionLoading}
            />
          ))
        )}
      </div>

          {total > reports.length && (
            <div className={styles.loadMore}>
              <Button variant="outline" onClick={() => refetch()}>
                Load More Reports
              </Button>
            </div>
          )}
        </div>
      ) : (
        <ModerationAnalytics />
      )}
    </div>
  );
};
