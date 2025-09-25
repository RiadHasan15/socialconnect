// Notifications service for managing user notifications
// Integrates with real-time updates and provides notification management

import { supabase } from './_publicConfigs';

export interface Notification {
  id: string;
  user_id: string;
  type: 'tip' | 'subscription' | 'like' | 'comment' | 'message' | 'follow' | 'admin' | 'premium_purchase';
  title: string;
  content: string;
  data?: any; // Additional JSON data
  read_at?: string;
  created_at: string;
}

export class NotificationService {
  /**
   * Get notifications for a user
   */
  static async getUserNotifications(
    userId: string,
    page = 0,
    limit = 20,
    unreadOnly = false
  ): Promise<{ notifications: Notification[]; hasMore: boolean; total: number }> {
    try {
      let query = supabase
        .from('notifications')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(page * limit, (page + 1) * limit - 1);

      if (unreadOnly) {
        query = query.is('read_at', null);
      }

      const { data: notifications, error, count } = await query;

      if (error) {
        console.error('Error fetching notifications:', error);
        return { notifications: [], hasMore: false, total: 0 };
      }

      const total = count || 0;
      const hasMore = (page + 1) * limit < total;

      return {
        notifications: notifications || [],
        hasMore,
        total
      };
    } catch (error) {
      console.error('Error in getUserNotifications:', error);
      return { notifications: [], hasMore: false, total: 0 };
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId);

      if (error) {
        console.error('Error marking notification as read:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in markAsRead:', error);
      return false;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  static async markAllAsRead(userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .is('read_at', null);

      if (error) {
        console.error('Error marking all notifications as read:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in markAllAsRead:', error);
      return false;
    }
  }

  /**
   * Get unread notifications count
   */
  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .is('read_at', null);

      if (error) {
        console.error('Error getting unread count:', error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error('Error in getUnreadCount:', error);
      return 0;
    }
  }

  /**
   * Create a new notification
   */
  static async createNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    content: string,
    data?: any
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert([{
          user_id: userId,
          type,
          title,
          content,
          data: data || null,
          created_at: new Date().toISOString()
        }]);

      if (error) {
        console.error('Error creating notification:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in createNotification:', error);
      return false;
    }
  }

  /**
   * Delete a notification
   */
  static async deleteNotification(notificationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) {
        console.error('Error deleting notification:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in deleteNotification:', error);
      return false;
    }
  }

  /**
   * Clear all notifications for a user
   */
  static async clearAllNotifications(userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId);

      if (error) {
        console.error('Error clearing notifications:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in clearAllNotifications:', error);
      return false;
    }
  }

  /**
   * Helper: Create tip notification
   */
  static async createTipNotification(
    recipientId: string,
    senderName: string,
    amount: number,
    tipId: string
  ): Promise<boolean> {
    // Convert coins to GBP (£) - using the same conversion as the system
    const gbpAmount = (amount * 0.0095).toFixed(2);
    return this.createNotification(
      recipientId,
      'tip',
      '💰 New Tip Received!',
      `${senderName} tipped you £${gbpAmount}`,
      { tipId, amount, senderName, currency: 'GBP' }
    );
  }

  /**
   * Helper: Create subscription notification
   */
  static async createSubscriptionNotification(
    creatorId: string,
    subscriberName: string,
    subscriptionId: string
  ): Promise<boolean> {
    return this.createNotification(
      creatorId,
      'subscription',
      '🎉 New Subscriber!',
      `${subscriberName} subscribed to your content`,
      { subscriptionId, subscriberName }
    );
  }

  /**
   * Helper: Create like notification
   */
  static async createLikeNotification(
    postOwnerId: string,
    likerName: string,
    postId: string
  ): Promise<boolean> {
    return this.createNotification(
      postOwnerId,
      'like',
      '❤️ New Like',
      `${likerName} liked your post`,
      { postId, likerName }
    );
  }

  /**
   * Helper: Create comment notification
   */
  static async createCommentNotification(
    postOwnerId: string,
    commenterName: string,
    postId: string,
    commentId: string
  ): Promise<boolean> {
    return this.createNotification(
      postOwnerId,
      'comment',
      '💬 New Comment',
      `${commenterName} commented on your post`,
      { postId, commentId, commenterName }
    );
  }

  /**
   * Helper: Create follow notification
   */
  static async createFollowNotification(
    followedUserId: string,
    followerName: string,
    followId: string
  ): Promise<boolean> {
    return this.createNotification(
      followedUserId,
      'follow',
      '👥 New Follower',
      `${followerName} started following you`,
      { followId, followerName }
    );
  }

  /**
   * Helper: Create premium post purchase notification
   */
  static async createPremiumPostPurchaseNotification(
    creatorId: string,
    buyerName: string,
    price: number,
    purchaseId: string
  ): Promise<boolean> {
    return this.createNotification(
      creatorId,
      'premium_purchase',
      '💰 Premium Post Purchased!',
      `${buyerName} purchased your premium post for £${price.toFixed(2)}`,
      { purchaseId, buyerName, price }
    );
  }
}
