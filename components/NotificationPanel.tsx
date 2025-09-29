import React, { useState, useEffect } from 'react';
import { Bell, Check, X, Trash2 } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarFallback, AvatarImage } from './Avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './Sheet';
import { MessagingService } from '../helpers/messagingService';
import { NotificationService, Notification } from '../helpers/notificationService';
import { RealtimeService } from '../helpers/realtimeService';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import styles from './NotificationPanel.module.css';

export function NotificationPanel() {
  const auth = useAuth();
  const user = auth?.user;
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  // Pre-load notifications when user logs in (not when panel opens)
  useEffect(() => {
    if (user?.id && !hasLoaded) {
      // Load unread count first for immediate badge display
      loadUnreadCount();
      // Then load full notifications
      loadNotifications();
    }
  }, [user?.id, hasLoaded]);

  // Refresh notifications when panel opens (but show cached data immediately)
  useEffect(() => {
    if (isOpen && user?.id && hasLoaded) {
      refreshNotifications();
    }
  }, [isOpen, user?.id, hasLoaded]);

  // Set up real-time subscription
  useEffect(() => {
    if (!user?.id) return;

    const subscription = RealtimeService.subscribeToNotifications(
      user.id,
      (notification) => {
        setNotifications(prev => [notification, ...prev]);
        setUnreadCount(prev => prev + 1);
      }
    );

    // Unread count is already loaded in the main effect

    return () => {
      RealtimeService.unsubscribe(`notifications:${user.id}`);
    };
  }, [user?.id]);

  const loadNotifications = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      const { notifications: userNotifications } = await NotificationService.getUserNotifications(user.id, 0, 20);
      setNotifications(userNotifications);
      
      // Calculate unread count
      const unreadNotifications = userNotifications.filter(n => !n.read_at);
      setUnreadCount(unreadNotifications.length);
    } catch (error) {
      console.error('Error loading notifications:', error);
      toast.error('Failed to load notifications');
    } finally {
      setIsLoading(false);
      setHasLoaded(true); // Mark as loaded regardless of success/failure
    }
  };

  const refreshNotifications = async () => {
    if (!user?.id) return;
    
    setIsRefreshing(true);
    try {
      const { notifications: userNotifications } = await NotificationService.getUserNotifications(user.id, 0, 20);
      setNotifications(userNotifications);
      
      // Calculate unread count from displayed notifications
      const unreadNotifications = userNotifications.filter(n => !n.read_at);
      setUnreadCount(unreadNotifications.length);
      
      // Also refresh the unread count separately to ensure accuracy
      await loadUnreadCount();
    } catch (error) {
      console.error('Error refreshing notifications:', error);
      // Don't show error toast for background refresh
    } finally {
      setIsRefreshing(false);
    }
  };

  const loadUnreadCount = async () => {
    if (!user?.id) return;
    
    try {
      const count = await NotificationService.getUnreadCount(user.id);
      setUnreadCount(count);
    } catch (error) {
      console.error('Error loading unread count:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const success = await NotificationService.markAsRead(notificationId);
      if (success) {
        setNotifications(prev => 
          prev.map(n => 
            n.id === notificationId 
              ? { ...n, read_at: new Date().toISOString() } 
              : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      toast.error('Failed to mark as read');
    }
  };

  const markAllAsRead = async () => {
    if (!user?.id) return;
    
    try {
      const success = await NotificationService.markAllAsRead(user.id);
      if (success) {
        setNotifications(prev => 
          prev.map(n => ({ ...n, read_at: new Date().toISOString() }))
        );
        setUnreadCount(0);
        toast.success('All notifications marked as read');
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
      toast.error('Failed to mark all as read');
    }
  };

  const deleteNotification = async (notificationId: string) => {
    // Find the notification before deleting for unread count update
    const notificationToDelete = notifications.find(n => n.id === notificationId);
    
    // Add to deleting state (for visual feedback)
    setDeletingIds(prev => new Set(prev).add(notificationId));
    
    // Optimistically update UI immediately (instant feedback)
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    
    // Update unread count if it was unread
    if (notificationToDelete && !notificationToDelete.read_at) {
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    
    // Show success toast immediately
    toast.success('Notification deleted');
    
    // Delete from database in background (don't block UI)
    try {
      const success = await NotificationService.deleteNotification(notificationId);
      
      if (!success) {
        // If deletion failed, revert the UI changes
        setNotifications(prev => [...prev, notificationToDelete!]);
        if (notificationToDelete && !notificationToDelete.read_at) {
          setUnreadCount(prev => prev + 1);
        }
        toast.error('Failed to delete notification');
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      // Revert UI changes on error
      setNotifications(prev => [...prev, notificationToDelete!]);
      if (notificationToDelete && !notificationToDelete.read_at) {
        setUnreadCount(prev => prev + 1);
      }
      toast.error('Failed to delete notification');
    } finally {
      // Remove from deleting state
      setDeletingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(notificationId);
        return newSet;
      });
    }
  };

  const getNotificationIcon = (type: string, data?: any) => {
    // If we have user data, we could show profile pictures here
    // For now, let's use better icons
    switch (type) {
      case 'tip': return '💰';
      case 'subscription': return '🎉';
      case 'like': return '❤️';
      case 'comment': return '💬';
      case 'follow': return '👥';
      case 'message': return '📨';
      default: return '🔔';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className={styles.trigger}>
          <div className={styles.bellContainer}>
            <Bell size={20} />
            {unreadCount > 0 && (
              <Badge variant="notification" className={styles.badge}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Badge>
            )}
          </div>
        </Button>
      </SheetTrigger>
      
      <SheetContent side="right" className={styles.panel}>
        <SheetHeader>
          <div className={styles.header}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <SheetTitle>Notifications</SheetTitle>
              {isRefreshing && (
                <div className={styles.refreshSpinner}></div>
              )}
            </div>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                <Check size={16} />
                Mark all read
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className={styles.content}>
          {isLoading && !hasLoaded ? (
            <div className={styles.loading}>
              <div className={styles.spinner}></div>
              <p>Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className={styles.empty}>
              <Bell size={48} />
              <h3>No notifications</h3>
              <p>You're all caught up!</p>
            </div>
          ) : (
            <div className={styles.list}>
              {notifications.map((notification) => (
                <div 
                  key={notification.id} 
                  className={`${styles.item} ${!notification.read_at ? styles.unread : ''}`}
                >
                  <div className={styles.icon}>
                    {notification.sender_profile?.avatar_url ? (
                      <Avatar className={styles.senderAvatar}>
                        <AvatarImage 
                          src={notification.sender_profile.avatar_url} 
                          alt={notification.sender_profile.display_name || notification.sender_profile.username}
                        />
                        <AvatarFallback>
                          {(notification.sender_profile.display_name || notification.sender_profile.username || '?').charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ) : (
                      <div className={styles.emojiIcon}>
                        {getNotificationIcon(notification.type)}
                      </div>
                    )}
                  </div>
                  
                  <div className={styles.notificationContent}>
                    <h4 className={styles.title}>{notification.title}</h4>
                    <p className={styles.message}>{notification.content}</p>
                    <span className={styles.time}>
                      {formatTimeAgo(notification.created_at)}
                    </span>
                  </div>

                  <div className={styles.actions}>
                    {!notification.read_at && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => markAsRead(notification.id)}
                        className={styles.actionButton}
                      >
                        <Check size={14} />
                      </Button>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteNotification(notification.id)}
                      className={styles.actionButton}
                      disabled={deletingIds.has(notification.id)}
                    >
                      {deletingIds.has(notification.id) ? (
                        <div className={styles.deleteSpinner}></div>
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
