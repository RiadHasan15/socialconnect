// Real-time service for Supabase subscriptions
// Handles live updates for notifications, messages, and feed changes

import { supabase } from './_publicConfigs';
import { toast } from 'sonner';

export class RealtimeService {
  private static subscriptions: Map<string, any> = new Map();

  /**
   * Subscribe to real-time notifications for a user
   */
  static subscribeToNotifications(userId: string, onNotification: (notification: any) => void) {
    if (!userId) return null;

    const subscription = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('New notification:', payload);
          onNotification(payload.new);
          
          // Show toast notification
          toast.info(payload.new.content || 'New notification');
        }
      )
      .subscribe();

    this.subscriptions.set(`notifications:${userId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time messages in a conversation
   */
  static subscribeToMessages(conversationId: string, onMessage: (message: any) => void) {
    if (!conversationId) return null;

    const subscription = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          console.log('New message:', payload);
          onMessage(payload.new);
        }
      )
      .subscribe();

    this.subscriptions.set(`messages:${conversationId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time feed updates (new posts)
   */
  static subscribeToFeedUpdates(onNewPost: (post: any) => void) {
    const subscription = supabase
      .channel('feed-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'posts'
        },
        (payload) => {
          console.log('New post in feed:', payload);
          onNewPost(payload.new);
          
          // Show toast for new post
          toast.success('New post available!');
        }
      )
      .subscribe();

    this.subscriptions.set('feed-updates', subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time post interactions (likes, comments)
   */
  static subscribeToPostInteractions(postId: string, onInteraction: (interaction: any) => void) {
    if (!postId) return null;

    // Subscribe to likes
    const likesSubscription = supabase
      .channel(`post-likes:${postId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_likes',
          filter: `post_id=eq.${postId}`
        },
        (payload) => {
          console.log('Post like update:', payload);
          onInteraction({ type: 'like', ...payload });
        }
      )
      .subscribe();

    // Subscribe to comments
    const commentsSubscription = supabase
      .channel(`post-comments:${postId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'post_comments',
          filter: `post_id=eq.${postId}`
        },
        (payload) => {
          console.log('New comment:', payload);
          onInteraction({ type: 'comment', ...payload });
        }
      )
      .subscribe();

    this.subscriptions.set(`post-likes:${postId}`, likesSubscription);
    this.subscriptions.set(`post-comments:${postId}`, commentsSubscription);
    
    return { likesSubscription, commentsSubscription };
  }

  /**
   * Subscribe to real-time subscription changes (follow/unfollow)
   */
  static subscribeToSubscriptionUpdates(userId: string, onUpdate: (update: any) => void) {
    if (!userId) return null;

    const subscription = supabase
      .channel(`subscriptions:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subscriptions',
          filter: `creator_id=eq.${userId}`
        },
        (payload) => {
          console.log('Subscription update:', payload);
          onUpdate(payload);
          
          if (payload.eventType === 'INSERT') {
            toast.success('New subscriber!');
          }
        }
      )
      .subscribe();

    this.subscriptions.set(`subscriptions:${userId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time follow status changes
   */
  static subscribeToFollowUpdates(userId: string, onFollowUpdate: (update: any) => void) {
    if (!userId) return null;

    // Subscribe to follows where this user is being followed
    const followedSubscription = supabase
      .channel(`follows-received:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'follows',
          filter: `following_id=eq.${userId}`
        },
        (payload) => {
          console.log('Follow update (received):', payload);
          onFollowUpdate({ 
            type: 'received', 
            event: payload.eventType,
            data: payload 
          });
        }
      )
      .subscribe();

    // Subscribe to follows where this user is following others
    const followingSubscription = supabase
      .channel(`follows-made:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'follows',
          filter: `follower_id=eq.${userId}`
        },
        (payload) => {
          console.log('Follow update (made):', payload);
          onFollowUpdate({ 
            type: 'made', 
            event: payload.eventType,
            data: payload 
          });
        }
      )
      .subscribe();

    this.subscriptions.set(`follows-received:${userId}`, followedSubscription);
    this.subscriptions.set(`follows-made:${userId}`, followingSubscription);
    
    return { followedSubscription, followingSubscription };
  }

  /**
   * Subscribe to real-time tip notifications
   */
  static subscribeToTips(userId: string, onTip: (tip: any) => void) {
    if (!userId) return null;

    const subscription = supabase
      .channel(`tips:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'transactions',
          filter: `recipient_id=eq.${userId},type=eq.tip`
        },
        (payload) => {
          console.log('New tip received:', payload);
          onTip(payload.new);
          
          // Show celebratory tip notification
          toast.success(`💰 You received a tip of $${payload.new.amount}!`);
        }
      )
      .subscribe();

    this.subscriptions.set(`tips:${userId}`, subscription);
    return subscription;
  }

  /**
   * Unsubscribe from a specific channel
   */
  static unsubscribe(channelName: string) {
    const subscription = this.subscriptions.get(channelName);
    if (subscription) {
      subscription.unsubscribe();
      this.subscriptions.delete(channelName);
    }
  }

  /**
   * Unsubscribe from all channels
   */
  static unsubscribeAll() {
    this.subscriptions.forEach((subscription, channelName) => {
      subscription.unsubscribe();
    });
    this.subscriptions.clear();
  }

  /**
   * Check connection status
   */
  static getConnectionStatus() {
    return supabase.realtime.isConnected();
  }

  /**
   * Get active subscriptions count
   */
  static getActiveSubscriptionsCount() {
    return this.subscriptions.size;
  }
}
