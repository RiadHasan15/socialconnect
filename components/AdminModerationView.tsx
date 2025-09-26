import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarFallback, AvatarImage } from './Avatar';
import { 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Filter, 
  Search,
  Eye,
  MessageSquare,
  User,
  FileText,
  Flag,
  MoreHorizontal,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { ReportingService, ModerationQueueItem } from '../helpers/reportingService';
import { toast } from 'sonner';
import styles from './AdminModerationView.module.css';

interface AdminModerationViewProps {
  className?: string;
}

interface FilterState {
  status: string;
  priority: string;
  type: string;
  reason: string;
}

export default function AdminModerationView({ className }: AdminModerationViewProps) {
  const [reports, setReports] = useState<ModerationQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReports, setSelectedReports] = useState<Set<string>>(new Set());
  const [expandedReport, setExpandedReport] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    status: 'pending',
    priority: '',
    type: '',
    reason: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalReports, setTotalReports] = useState(0);
  const [stats, setStats] = useState<any>(null);

  const ITEMS_PER_PAGE = 20;

  // Load reports
  const loadReports = async () => {
    try {
      setLoading(true);
      const data = await ReportingService.getModerationQueue(
        ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE,
        filters.status || undefined,
        filters.priority || undefined
      );
      setReports(data);
      setTotalReports(data.length);
    } catch (error) {
      console.error('Error loading reports:', error);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  // Load statistics
  const loadStats = async () => {
    try {
      const data = await ReportingService.getModerationDashboard();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  useEffect(() => {
    loadReports();
    loadStats();
  }, [currentPage, filters]);

  // Handle report status update
  const handleUpdateStatus = async (reportId: string, status: string, actionTaken?: string) => {
    try {
      await ReportingService.updateReportStatus(reportId, status as any, actionTaken);
      toast.success('Report status updated');
      loadReports();
      loadStats();
    } catch (error) {
      console.error('Error updating report status:', error);
      toast.error('Failed to update report status');
    }
  };

  // Handle bulk actions
  const handleBulkAction = async (action: string) => {
    if (selectedReports.size === 0) {
      toast.error('Please select reports to perform bulk action');
      return;
    }

    try {
      const reportIds = Array.from(selectedReports);
      await ReportingService.bulkUpdateReportStatus(reportIds, action as any);
      toast.success(`Updated ${reportIds.length} reports`);
      setSelectedReports(new Set());
      loadReports();
      loadStats();
    } catch (error) {
      console.error('Error performing bulk action:', error);
      toast.error('Failed to perform bulk action');
    }
  };

  // Toggle report selection
  const toggleReportSelection = (reportId: string) => {
    const newSelection = new Set(selectedReports);
    if (newSelection.has(reportId)) {
      newSelection.delete(reportId);
    } else {
      newSelection.add(reportId);
    }
    setSelectedReports(newSelection);
  };

  // Select all reports
  const selectAllReports = () => {
    if (selectedReports.size === reports.length) {
      setSelectedReports(new Set());
    } else {
      setSelectedReports(new Set(reports.map(r => r.id)));
    }
  };

  // Get priority color
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'red';
      case 'high': return 'orange';
      case 'medium': return 'yellow';
      case 'low': return 'green';
      default: return 'gray';
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'yellow';
      case 'reviewed': return 'blue';
      case 'actioned': return 'green';
      case 'dismissed': return 'gray';
      default: return 'gray';
    }
  };

  // Get target type icon
  const getTargetTypeIcon = (type: string) => {
    switch (type) {
      case 'post': return <FileText size={16} />;
      case 'comment': return <MessageSquare size={16} />;
      case 'message': return <MessageSquare size={16} />;
      case 'conversation': return <MessageSquare size={16} />;
      case 'profile': return <User size={16} />;
      case 'tipsnap_comment': return <MessageSquare size={16} />;
      default: return <Flag size={16} />;
    }
  };

  // Filter reports
  const filteredReports = reports.filter(report => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        report.reporter_username?.toLowerCase().includes(searchLower) ||
        report.reason.toLowerCase().includes(searchLower) ||
        report.notes?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h2 className={styles.title}>Content Moderation</h2>
          <p className={styles.subtitle}>Review and manage user reports</p>
        </div>
        
        <div className={styles.actions}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            Filters
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={loadReports}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <div className={styles.stats}>
          {stats.map((stat: any) => (
            <div key={stat.status} className={styles.statCard}>
              <div className={styles.statHeader}>
                <Badge color={getStatusColor(stat.status)}>
                  {stat.status}
                </Badge>
                <span className={styles.statCount}>{stat.count}</span>
              </div>
              <div className={styles.statDetails}>
                <span>Urgent: {stat.urgent_count}</span>
                <span>High: {stat.high_count}</span>
                <span>Recent: {stat.recent_count}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      {showFilters && (
        <div className={styles.filters}>
          <div className={styles.filterRow}>
            <div className={styles.filterGroup}>
              <label>Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
                <option value="actioned">Actioned</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
            
            <div className={styles.filterGroup}>
              <label>Priority</label>
              <select
                value={filters.priority}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              >
                <option value="">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            
            <div className={styles.filterGroup}>
              <label>Type</label>
              <select
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              >
                <option value="">All Types</option>
                <option value="post">Posts</option>
                <option value="comment">Comments</option>
                <option value="message">Messages</option>
                <option value="conversation">Conversations</option>
                <option value="profile">Profiles</option>
                <option value="tipsnap_comment">TipSnap Comments</option>
              </select>
            </div>
            
            <div className={styles.filterGroup}>
              <label>Reason</label>
              <select
                value={filters.reason}
                onChange={(e) => setFilters({ ...filters, reason: e.target.value })}
              >
                <option value="">All Reasons</option>
                <option value="spam">Spam</option>
                <option value="harassment">Harassment</option>
                <option value="hate_speech">Hate Speech</option>
                <option value="violence">Violence</option>
                <option value="nudity">Nudity</option>
                <option value="fake_news">Misinformation</option>
                <option value="copyright">Copyright</option>
                <option value="impersonation">Impersonation</option>
                <option value="scam">Scam</option>
                <option value="inappropriate_content">Inappropriate Content</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className={styles.searchSection}>
        <div className={styles.searchInput}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search reports..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {selectedReports.size > 0 && (
          <div className={styles.bulkActions}>
            <span className={styles.selectedCount}>
              {selectedReports.size} selected
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('reviewed')}
            >
              Mark as Reviewed
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('dismissed')}
            >
              Dismiss
            </Button>
          </div>
        )}
      </div>

      {/* Reports Table */}
      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.loading}>
            <div className={styles.spinner} />
            Loading reports...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className={styles.emptyState}>
            <AlertTriangle size={48} />
            <h3>No reports found</h3>
            <p>No reports match your current filters.</p>
          </div>
        ) : (
          <div className={styles.table}>
            <div className={styles.tableHeader}>
              <div className={styles.checkboxColumn}>
                <input
                  type="checkbox"
                  checked={selectedReports.size === reports.length && reports.length > 0}
                  onChange={selectAllReports}
                />
              </div>
              <div className={styles.typeColumn}>Type</div>
              <div className={styles.reporterColumn}>Reporter</div>
              <div className={styles.reasonColumn}>Reason</div>
              <div className={styles.priorityColumn}>Priority</div>
              <div className={styles.statusColumn}>Status</div>
              <div className={styles.dateColumn}>Date</div>
              <div className={styles.actionsColumn}>Actions</div>
            </div>
            
            {filteredReports.map((report) => (
              <div key={report.id} className={styles.tableRow}>
                <div className={styles.checkboxColumn}>
                  <input
                    type="checkbox"
                    checked={selectedReports.has(report.id)}
                    onChange={() => toggleReportSelection(report.id)}
                  />
                </div>
                
                <div className={styles.typeColumn}>
                  <div className={styles.typeCell}>
                    {getTargetTypeIcon(report.target_type)}
                    <span>{report.target_type}</span>
                  </div>
                </div>
                
                <div className={styles.reporterColumn}>
                  <div className={styles.reporterCell}>
                    <Avatar size="sm">
                      <AvatarImage src="" />
                      <AvatarFallback>
                        {report.reporter_username?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className={styles.reporterInfo}>
                      <span className={styles.username}>
                        {report.reporter_username || 'Unknown'}
                      </span>
                      <span className={styles.email}>
                        {report.reporter_email}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className={styles.reasonColumn}>
                  <span className={styles.reason}>{report.reason}</span>
                </div>
                
                <div className={styles.priorityColumn}>
                  <Badge color={getPriorityColor(report.priority)}>
                    {report.priority}
                  </Badge>
                </div>
                
                <div className={styles.statusColumn}>
                  <Badge color={getStatusColor(report.status)}>
                    {report.status}
                  </Badge>
                </div>
                
                <div className={styles.dateColumn}>
                  <span className={styles.date}>
                    {new Date(report.created_at).toLocaleDateString()}
                  </span>
                </div>
                
                <div className={styles.actionsColumn}>
                  <div className={styles.actionButtons}>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setExpandedReport(
                        expandedReport === report.id ? null : report.id
                      )}
                    >
                      {expandedReport === report.id ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(report.id, 'reviewed')}
                    >
                      <CheckCircle size={16} />
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(report.id, 'dismissed')}
                    >
                      <XCircle size={16} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Expanded Report Details */}
      {expandedReport && (
        <div className={styles.expandedDetails}>
          {(() => {
            const report = reports.find(r => r.id === expandedReport);
            if (!report) return null;
            
            return (
              <div className={styles.detailsCard}>
                <div className={styles.detailsHeader}>
                  <h3>Report Details</h3>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setExpandedReport(null)}
                  >
                    <XCircle size={16} />
                  </Button>
                </div>
                
                <div className={styles.detailsContent}>
                  <div className={styles.detailRow}>
                    <label>Report ID:</label>
                    <span>{report.id}</span>
                  </div>
                  
                  <div className={styles.detailRow}>
                    <label>Target Type:</label>
                    <span>{report.target_type}</span>
                  </div>
                  
                  <div className={styles.detailRow}>
                    <label>Target ID:</label>
                    <span>{report.target_id}</span>
                  </div>
                  
                  <div className={styles.detailRow}>
                    <label>Reason:</label>
                    <span>{report.reason}</span>
                  </div>
                  
                  {report.notes && (
                    <div className={styles.detailRow}>
                      <label>Notes:</label>
                      <span>{report.notes}</span>
                    </div>
                  )}
                  
                  {report.screenshot_url && (
                    <div className={styles.detailRow}>
                      <label>Screenshot:</label>
                      <img 
                        src={report.screenshot_url} 
                        alt="Report screenshot"
                        className={styles.screenshot}
                      />
                    </div>
                  )}
                  
                  <div className={styles.detailRow}>
                    <label>Created:</label>
                    <span>{new Date(report.created_at).toLocaleString()}</span>
                  </div>
                </div>
                
                <div className={styles.detailsActions}>
                  <Button
                    onClick={() => handleUpdateStatus(report.id, 'actioned', 'Content removed')}
                  >
                    Remove Content
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleUpdateStatus(report.id, 'actioned', 'User warned')}
                  >
                    Warn User
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleUpdateStatus(report.id, 'dismissed')}
                  >
                    Dismiss Report
                  </Button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
