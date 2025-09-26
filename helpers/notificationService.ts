/**
 * Browser Push Notification Service
 * Handles browser notifications for new messages
 */

export interface NotificationPermission {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

export interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  data?: any;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  read: boolean;
  created_at: string;
  read_at?: string;
}

class NotificationService {
  private isSupported: boolean;
  private permission: NotificationPermission;

  constructor() {
    // Check if we're in a browser environment
    this.isSupported = typeof window !== 'undefined' && 'Notification' in window;
    this.permission = {
      granted: false,
      denied: false,
      default: false
    };
    
    if (this.isSupported) {
      this.updatePermissionStatus();
    }
  }

  /**
   * Check if notifications are supported by the browser
   */
  isNotificationSupported(): boolean {
    return this.isSupported;
  }

  /**
   * Get current permission status
   */
  getPermissionStatus(): NotificationPermission {
    return { ...this.permission };
  }

  /**
   * Update permission status from browser
   */
  private updatePermissionStatus(): void {
    if (!this.isSupported || typeof window === 'undefined') return;

    const permission = Notification.permission;
    this.permission = {
      granted: permission === 'granted',
      denied: permission === 'denied',
      default: permission === 'default'
    };
  }

  /**
   * Request notification permission from user
   */
  async requestPermission(): Promise<boolean> {
    if (!this.isSupported || typeof window === 'undefined') {
      console.warn('Notifications are not supported in this browser');
      return false;
    }

    if (this.permission.granted) {
      return true;
    }

    if (this.permission.denied) {
      console.warn('Notification permission has been denied');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      this.updatePermissionStatus();
      return permission === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  /**
   * Show a notification
   */
  async showNotification(options: NotificationOptions): Promise<Notification | null> {
    if (!this.isSupported || typeof window === 'undefined') {
      console.warn('Notifications are not supported in this browser');
      return null;
    }

    if (!this.permission.granted) {
      console.warn('Notification permission not granted');
      return null;
    }

    try {
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon || '/placeholder-logo.png',
        badge: options.badge || '/placeholder-logo.png',
        tag: options.tag,
        requireInteraction: options.requireInteraction || false,
        silent: options.silent || false,
        data: options.data
      });

      // Auto-close notification after 5 seconds unless requireInteraction is true
      if (!options.requireInteraction) {
        setTimeout(() => {
          notification.close();
        }, 5000);
      }

      return notification;
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  /**
   * Show notification for new message
   */
  async showMessageNotification(
    senderName: string, 
    messageContent: string, 
    conversationId: string
  ): Promise<Notification | null> {
    const title = `New message from ${senderName}`;
    const body = messageContent.length > 100 
      ? messageContent.substring(0, 100) + '...' 
      : messageContent;

    return this.showNotification({
      title,
      body,
      tag: `message-${conversationId}`,
      requireInteraction: false,
      data: {
        type: 'message',
        conversationId,
        senderName
      }
    });
  }

  /**
   * Show notification for new conversation
   */
  async showConversationNotification(
    senderName: string, 
    messageContent: string, 
    conversationId: string
  ): Promise<Notification | null> {
    const title = `New conversation with ${senderName}`;
    const body = messageContent.length > 100 
      ? messageContent.substring(0, 100) + '...' 
      : messageContent;

    return this.showNotification({
      title,
      body,
      tag: `conversation-${conversationId}`,
      requireInteraction: true,
      data: {
        type: 'conversation',
        conversationId,
        senderName
      }
    });
  }

  /**
   * Clear all notifications with a specific tag
   */
  clearNotificationsByTag(tag: string): void {
    if (!this.isSupported || typeof window === 'undefined') return;

    // Note: There's no direct way to clear notifications by tag
    // This is a limitation of the Web Notifications API
    console.log(`Would clear notifications with tag: ${tag}`);
  }

  /**
   * Close all notifications
   */
  closeAllNotifications(): void {
    if (!this.isSupported || typeof window === 'undefined') return;

    // Note: There's no direct way to close all notifications
    // This is a limitation of the Web Notifications API
    console.log('Would close all notifications');
  }

  /**
   * Get user notifications (for notification panel)
   */
  static async getUserNotifications(userId: string, offset: number = 0, limit: number = 20): Promise<{ notifications: Notification[]; total: number }> {
    try {
      // For now, return empty notifications since we don't have a notifications table
      // This would typically query a notifications table in the database
      return {
        notifications: [],
        total: 0
      };
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      return {
        notifications: [],
        total: 0
      };
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string): Promise<boolean> {
    try {
      // For now, return true since we don't have a notifications table
      // This would typically update a notifications table in the database
      return true;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  static async markAllAsRead(userId: string): Promise<boolean> {
    try {
      // For now, return true since we don't have a notifications table
      // This would typically update a notifications table in the database
      return true;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return false;
    }
  }

  /**
   * Delete a notification
   */
  static async deleteNotification(notificationId: string): Promise<boolean> {
    try {
      // For now, return true since we don't have a notifications table
      // This would typically delete from a notifications table in the database
      return true;
    } catch (error) {
      console.error('Error deleting notification:', error);
      return false;
    }
  }
}

// Create singleton instance
export const notificationService = new NotificationService();

// Export the class for testing
export { NotificationService };