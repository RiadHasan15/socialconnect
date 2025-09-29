/**
 * Admin Messages Component
 * Comprehensive admin messaging interface for refund requests and content reports
 * Created: January 3, 2025
 */

import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  AlertTriangle, 
  Clock, 
  Check, 
  X, 
  Eye, 
  EyeOff, 
  User, 
  FileText, 
  DollarSign,
  RefreshCw,
  Filter,
  Send
} from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
import { Alert, AlertDescription } from './Alert';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Skeleton } from './Skeleton';
import supabase from '../utils/supabase/client';
import { Database } from '../supabase/database.types';
import { toast } from 'sonner';
import { useAuth } from '../helpers/useAuth';
import styles from './AdminMessages.module.css';

interface AdminMessage {
  id: string;
  admin_response: string | null;
  created_at: string;
  message: string;
  post_id: string | null;
  priority: string | null;
  refund_request_id: string | null;
  responded_at: string | null;
  responded_by: string | null;
  status: string | null;
  title: string;
  type: string;
  updated_at: string;
  user_id: string | null;
  content_reports: Array<{
    action_details: any;
    action_taken: string | null;
    admin_notes: string | null;
    assigned_to: string | null;
    created_at: string;
    description: string | null;
    id: string;
    notes: string | null;
    post_id: string;
    priority: string | null;
    reason: string;
    reporter_id: string;
    reviewed_at: string | null;
    reviewed_by: string | null;
    screenshot_url: string | null;
    status: string | null;
    target_id: string | null;
    target_type: string | null;
    updated_at: string;
  }>;
  user_profile?: {
    username: string;
    display_name: string;
    avatar_url: string;
  };
}

interface AdminMessagesProps {
  className?: string;
}

interface MessageItemProps {
  message: AdminMessage;
  onResolve: (messageId: string, response: string) => Promise<void>;
  onMarkRead: (messageId: string) => Promise<void>;
  loading?: boolean;
}

const MessageItem: React.FC<MessageItemProps> = ({ message, onResolve, onMarkRead, loading = false }) => {
  const [showActions, setShowActions] = useState(false);
  const [adminResponse, setAdminResponse] = useState('');

  const handleResolve = async () => {
    if (!adminResponse.trim()) {
      toast.error('Please provide a response');
      return;
    }
    await onResolve(message.id, adminResponse);
    setShowActions(false);
    setAdminResponse('');
  };

  const getTypeIcon = (targetType: string) => {
    switch (targetType) {
      case 'post': return <FileText size={18} className="text-blue-500" />;
      case 'comment': return <MessageSquare size={18} className="text-green-500" />;
      case 'message': return <MessageSquare size={18} className="text-purple-500" />;
      case 'profile': return <User size={18} className="text-orange-500" />;
      default: return <AlertTriangle size={18} className="text-red-500" />;
    }
  };

  const getTypeLabel = (targetType: string) => {
    switch (targetType) {
      case 'post': return 'Post Report';
      case 'comment': return 'Comment Report';
      case 'message': return 'Message Report';
      case 'profile': return 'Profile Report';
      default: return 'Content Report';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'outline';
      case 'reviewed':
        return 'secondary';
      case 'actioned':
        return 'default';
      case 'dismissed':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const formatTimeAgo = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)} hours ago`;
    const days = Math.floor(diffInHours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  return (
    <Card className={styles.moderationItem}>
      <CardContent className={styles.itemContent}>
        <div className={styles.itemHeader}>
          <div className={styles.itemInfo}>
            <div className={styles.postInfo}>
              <h4 className={styles.postTitle}>{getTypeLabel(message.content_reports[0]?.target_type || "")} - {message.content_reports[0]?.reason || ""}</h4>
              <div className="flex items-center space-x-2">
                <Badge variant={getStatusBadgeVariant(message.content_reports[0]?.status || "")}> 
                  {(message.content_reports[0]?.status || "").toUpperCase()}
                </Badge>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(message.content_reports[0]?.priority || "")}`}>
                  {message.content_reports[0]?.priority || ""}
                </span>
              </div>
            </div>
            <div className={styles.timeInfo}>
              <Clock size={14} />
              <span>{formatTimeAgo(message.created_at)}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowActions(!showActions)}
            disabled={loading}
          >
            {showActions ? <X size={16} /> : <Eye size={16} />}
            {showActions ? 'Close' : 'View'}
          </Button>
        </div>

        <div className={styles.itemDetails}>
          <div className={styles.reportInfo}>
            <div className="flex items-center space-x-2 mb-2">
              {getTypeIcon(message.content_reports[0]?.target_type || "")}
              <span className="text-sm font-medium text-gray-700">
                {getTypeLabel(message.content_reports[0]?.target_type || "")}
              </span>
            </div>
            <p className={styles.reportDescription}>
              {message.message}
            </p>
          </div>

          {message.user_profile && (
            <div className={styles.reporterInfo}>
              <div className="flex items-center space-x-2">
                <Avatar className="w-8 h-8">
                  {message.user_profile.avatar_url ? (
                    <AvatarImage src={message.user_profile.avatar_url} />
                  ) : (
                    <AvatarFallback>
                      <User size={16} />
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {message.user_profile.display_name}
                  </p>
                  <p className="text-xs text-gray-500">
                    @{message.user_profile.username}
                  </p>
                </div>
              </div>
            </div>
          )}

          {message.content_reports[0]?.notes && (
            <div className={styles.postContext}>
              <div className="flex items-center space-x-2 mb-1">
                <FileText size={14} className="text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Report Notes</span>
              </div>
              <p className="text-sm text-gray-600 line-clamp-2">
                {message.content_reports[0]?.notes}
              </p>
            </div>
          )}
        </div>

        {showActions && (
          <div className={styles.actionPanel}>
            <div className={styles.actionContent}>
              <h5 className={styles.actionTitle}>Admin Response</h5>
              <textarea
                value={adminResponse}
                onChange={(e) => setAdminResponse(e.target.value)}
                placeholder="Add your response to the user..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={3}
              />
              <div className={styles.actionButtons}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowActions(false);
                    setAdminResponse('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleResolve}
                  disabled={!adminResponse.trim() || loading}
                >
                  <Send size={16} />
                  Mark as Resolved
                </Button>
              </div>
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  );
};

export const AdminMessages: React.FC<AdminMessagesProps> = ({ className = '' }) => {
  const auth = useAuth();
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'refund_request' | 'content_report'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (auth?.isAuthReady && auth?.user) {
      fetchMessages();
    }
  }, [filter, auth?.isAuthReady, auth?.user]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check authentication first
      if (!auth?.user) {
        setError('Authentication required');
        return;
      }

      // Get session token for API calls
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      // Try fetching via API endpoint instead of direct Supabase call
      if (token) {
        const response = await fetch('/api/admin/content-reports', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          setMessages(data.reports || []);
          return;
        }
      }
      
      // Fallback to direct Supabase query
      let query = supabase
        .from('content_reports')
        .select(`
          *
        `)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        if (filter === 'unread') {
          query = query.eq('status', 'pending');
        } else if (filter === 'content_report') {
          // Just get all content reports
        } else {
          query = query.eq('target_type', filter);
        }
      }

      const { data: reportsData, error: reportsError } = await query;

      if (reportsError) {
        throw reportsError;
      }

      if (!reportsData || reportsData.length === 0) {
        setMessages([]);
        return;
      }

      // Convert content reports to AdminMessage format
      const userIds = [...new Set(reportsData.map(report => report.reporter_id).filter((id): id is string => !!id))];

      let userProfiles: any[] = [];
      if (userIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .in('id', userIds);

        if (!profilesError) {
          userProfiles = profilesData || [];
        }
      }

      const profilesMap = new Map(userProfiles.map(profile => [profile.id, profile]));

      // Transform content reports into AdminMessage format
      const enrichedMessages: AdminMessage[] = reportsData.map(report => ({
        id: report.id,
        admin_response: report.admin_notes,
        created_at: report.created_at,
        message: report.description || 'No description provided',
        post_id: report.target_type === 'post' ? report.target_id : null,
        priority: report.priority,
        refund_request_id: null,
        responded_at: report.reviewed_at,
        responded_by: report.reviewed_by,
        status: report.status,
        title: `${report.reason} - ${report.target_type}`,
        type: 'content_report',
        updated_at: report.updated_at,
        user_id: report.reporter_id,
        content_reports: [report],
        user_profile: report.reporter_id ? profilesMap.get(report.reporter_id) : undefined,
      }));

      setMessages(enrichedMessages);
    } catch (error) {
      console.error('Error fetching admin messages:', error);
      setError('Failed to load admin messages');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (messageId: string) => {
    try {
      // Find the message to get the report_id
      const message = messages.find(msg => msg.id === messageId);
      if (!message) throw new Error('Message not found');

      // Update the status in the content_reports table
      const { error } = await (supabase as any)
        .from('content_reports')
        .update({ status: 'reviewed' })
        .eq('id', message.content_reports[0]?.id);

      if (error) throw error;

      // Update local state
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { 
          ...msg, 
          content_reports: { 
            ...msg.content_reports, 
            status: 'reviewed' as const 
          } 
        } : msg
      ));
      
      toast.success('Message marked as reviewed');
    } catch (error) {
      console.error('Error marking message as read:', error);
      toast.error('Failed to mark message as read');
    }
  };

  const handleResolveMessage = async (messageId: string, response: string) => {
    try {
      setActionLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Find the message to get the report_id
      const message = messages.find(msg => msg.id === messageId);
      if (!message) throw new Error('Message not found');

      // Update the status in the content_reports table
      const { error } = await (supabase as any)
        .from('content_reports')
        .update({ 
          status: 'actioned',
          action_taken: response,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', message.content_reports[0]?.id);

      if (error) throw error;

      // Update local state
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { 
          ...msg, 
          content_reports: { 
            ...msg.content_reports, 
            status: 'actioned' as const 
          } 
        } : msg
      ));

      toast.success('Message resolved successfully');
    } catch (error) {
      console.error('Error resolving message:', error);
      toast.error('Failed to resolve message');
    } finally {
      setActionLoading(false);
    }
  };

  const unreadCount = messages.filter(msg => msg.content_reports[0]?.status === 'pending').length;
  const resolvedCount = messages.filter(msg => msg.content_reports[0]?.status === 'actioned').length;
  const reportCount = messages.filter(msg => msg.content_reports[0]?.target_type === 'post').length;

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <div>
              <h1 className={styles.title}>Admin Messages</h1>
              <p className={styles.description}>Manage refund requests and content reports</p>
            </div>
          </div>
        </div>
        <div className={styles.statsGrid}>
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className={styles.statCard}>
              <CardContent className={styles.statContent}>
                <Skeleton className="w-12 h-12 rounded-lg" />
                <div className={styles.statInfo}>
                  <Skeleton className="w-16 h-6 mb-2" />
                  <Skeleton className="w-20 h-4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className={styles.reportsList}>
          {[1, 2, 3].map(i => (
            <Card key={i} className={styles.moderationItem}>
              <CardContent className={styles.itemContent}>
                <Skeleton className="w-full h-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div>
            <h1 className={styles.title}>Admin Messages</h1>
            <p className={styles.description}>Manage refund requests and content reports</p>
          </div>
          <div className={styles.headerActions}>
            <div className="flex items-center space-x-2">
              <Filter size={16} className="text-gray-500" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Messages</option>
                <option value="unread">Unread</option>
                <option value="refund_request">Refund Requests</option>
                <option value="content_report">Content Reports</option>
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMessages}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <div className="font-medium">{error}</div>
              <div className="mt-2 text-sm">
                This might be due to missing permissions or database issues. 
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="ml-2 h-6 text-xs"
                  onClick={fetchMessages}
                >
                  Try Again
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Stats Cards */}
      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <MessageSquare size={20} />
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{unreadCount}</div>
              <div className={styles.statLabel}>Unread Messages</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <Check size={20} />
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{resolvedCount}</div>
              <div className={styles.statLabel}>Resolved</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <DollarSign size={20} />
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{messages.length}</div>
              <div className={styles.statLabel}>Total Messages</div>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <AlertTriangle size={20} />
            </div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{reportCount}</div>
              <div className={styles.statLabel}>Content Reports</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Messages List */}
      <div className={styles.reportsList}>
        {messages.length === 0 ? (
          <Card className={styles.emptyState}>
            <CardContent className={styles.emptyContent}>
              <MessageSquare size={48} className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No Messages to Review</h3>
              <p className={styles.emptyDescription}>
                All caught up! No pending messages at the moment.
              </p>
            </CardContent>
          </Card>
        ) : (
          messages.map(message => (
            <MessageItem
              key={message.id}
              message={message}
              onResolve={handleResolveMessage}
              onMarkRead={handleMarkRead}
              loading={actionLoading}
            />
          ))
        )}
      </div>
    </div>
  );
};
