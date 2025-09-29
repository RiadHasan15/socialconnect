"use client";

import React, { useState, useEffect } from 'react';
import { Check, X, Trash2, Bell } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarFallback, AvatarImage } from './Avatar';
import { NotificationService, Notification } from '../helpers/notificationService';
import { RealtimeService } from '../helpers/realtimeService';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import styles from './MobileNotificationList.module.css';

interface MobileNotificationListProps {
  onClose?: () => void;
}

export function MobileNotificationList({ onClose }: MobileNotificationListProps) {
  const auth = useAuth();
  const user = auth?.user;
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  // Load notifications when component mounts
  useEffect(() => {
    if (user?.id) {
      loadNotifications();
    }
  }, [user?.id]);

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
    const notificationToDelete = notifications.find(n => n.id === notificationId);
    
    setDeletingIds(prev => new Set(prev).add(notificationId));
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    
    if (notificationToDelete && !notificationToDelete.read_at) {
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    
    toast.success('Notification deleted');
    
    try {
      const success = await NotificationService.deleteNotification(notificationId);
      
      if (!success) {
        setNotifications(prev => [...prev, notificationToDelete!]);
        if (notificationToDelete && !notificationToDelete.read_at) {
          setUnreadCount(prev => prev + 1);
        }
        toast.error('Failed to delete notification');
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      setNotifications(prev => [...prev, notificationToDelete!]);
      if (notificationToDelete && !notificationToDelete.read_at) {
        setUnreadCount(prev => prev + 1);
      }
      toast.error('Failed to delete notification');
    } finally {
      setDeletingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(notificationId);
        return newSet;
      });
    }
  };

  const getNotificationIcon = (type: string) => {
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
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h3 className={styles.title}>Notifications</h3>
          {unreadCount > 0 && (
            <Badge variant="notification" className={styles.unreadBadge}>
              {unreadCount}
            </Badge>
          )}
        </div>
        
        <div className={styles.actions}>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={markAllAsRead}
              className={styles.markAllButton}
            >
              <Check size={16} />
              Mark all read
            </Button>
          )}
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X size={16} />
            </Button>
          )}
        </div>
      </div>

      <div className={styles.content}>
        {isLoading ? (
          <div className={styles.loading}>
            <div className={styles.loadingText}>Loading notifications...</div>
          </div>
        ) : notifications.length === 0 ? (
          <div className={styles.empty}>
            <Bell size={48} className={styles.emptyIcon} />
            <h4 className={styles.emptyTitle}>No notifications yet</h4>
            <p className={styles.emptyDescription}>
              When you get tips, likes, or comments, they'll appear here.
            </p>
          </div>
        ) : (
          <div className={styles.notificationList}>
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`${styles.notificationItem} ${!notification.read_at ? styles.unread : ''} ${deletingIds.has(notification.id) ? styles.deleting : ''}`}
              >
                <div className={styles.notificationIcon}>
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
                  <h5 className={styles.notificationTitle}>{notification.title}</h5>
                  <p className={styles.notificationText}>{notification.content}</p>
                  <span className={styles.notificationTime}>
                    {formatTimeAgo(notification.created_at)}
                  </span>
                </div>
                
                <div className={styles.notificationActions}>
                  {!notification.read_at && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markAsRead(notification.id)}
                      className={styles.actionButton}
                    >
                      <Check size={16} />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteNotification(notification.id)}
                    className={styles.deleteButton}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}