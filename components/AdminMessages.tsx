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
import { supabase } from '../supabase/client';
import { toast } from 'sonner';
import styles from './ContentModeration.module.css';

interface AdminMessage {
  id: string;
  report_id: string;
  sender_id: string;
  message: string;
  is_internal: boolean;
  created_at: string;
  content_reports: {
    id: string;
    target_type: string;
    target_id: string;
    reason: string;
    notes: string | null;
    status: 'pending' | 'reviewed' | 'actioned' | 'dismissed';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    created_at: string;
    updated_at: string;
  };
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
              <h4 className={styles.postTitle}>{message.title}</h4>
              <div className="flex items-center space-x-2">
                <Badge variant={getStatusBadgeVariant(message.content_reports.status)}>
                  {message.content_reports.status.toUpperCase()}
                </Badge>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(message.content_reports.priority)}`}>
                  {message.content_reports.priority}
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
              {getTypeIcon(message.content_reports.target_type)}
              <span className="text-sm font-medium text-gray-700">
                {getTypeLabel(message.content_reports.target_type)}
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

          {message.post && (
            <div className={styles.postContext}>
              <div className="flex items-center space-x-2 mb-1">
                <FileText size={14} className="text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Related Post</span>
              </div>
              <p className="text-sm text-gray-600 line-clamp-2">
                {message.post.caption}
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

        {message.admin_response && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <h5 className="text-sm font-semibold text-green-900 mb-1">Admin Response</h5>
            <p className="text-sm text-green-800 whitespace-pre-wrap">
              {message.admin_response}
            </p>
            {message.responded_at && (
              <p className="text-xs text-green-600 mt-1">
                Responded on {new Date(message.responded_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const AdminMessages: React.FC<AdminMessagesProps> = ({ className = '' }) => {
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'refund_request' | 'content_report'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMessages();
  }, [filter]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let query = supabase
        .from('admin_messages')
        .select(`
          *,
          content_reports!inner(
            id,
            target_type,
            target_id,
            reason,
            notes,
            status,
            priority,
            created_at,
            updated_at
          )
        `)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        if (filter === 'unread') {
          query = query.eq('content_reports.status', 'pending');
        } else {
          query = query.eq('content_reports.target_type', filter);
        }
      }

      const { data: messagesData, error: messagesError } = await query;

      if (messagesError) {
        throw messagesError;
      }

      if (!messagesData || messagesData.length === 0) {
        setMessages([]);
        return;
      }

      const userIds = [...new Set(messagesData.map(msg => msg.sender_id).filter(Boolean))];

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

      const enrichedMessages: AdminMessage[] = messagesData.map(msg => ({
        ...msg,
        user_profile: msg.sender_id ? profilesMap.get(msg.sender_id) : undefined,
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
      const { error } = await supabase
        .from('admin_messages')
        .update({ status: 'read' })
        .eq('id', messageId);

      if (error) throw error;

      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, status: 'read' as const } : msg
      ));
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

      const { error } = await supabase
        .from('admin_messages')
        .update({ 
          status: 'resolved',
          admin_response: response,
          responded_by: user.id,
          responded_at: new Date().toISOString()
        })
        .eq('id', messageId);

      if (error) throw error;

      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { 
          ...msg, 
          status: 'resolved' as const,
          admin_response: response,
          responded_by: user.id,
          responded_at: new Date().toISOString()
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

  const unreadCount = messages.filter(msg => msg.status === 'unread').length;
  const resolvedCount = messages.filter(msg => msg.status === 'resolved').length;
  const refundCount = messages.filter(msg => msg.type === 'refund_request').length;
  const reportCount = messages.filter(msg => msg.type === 'content_report').length;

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
        <Alert className={styles.alert}>
          <AlertTriangle size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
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
              <div className={styles.statValue}>{refundCount}</div>
              <div className={styles.statLabel}>Refund Requests</div>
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
