// Real-time service for Supabase subscriptions
// Handles live updates for notifications, messages, and feed changes

import supabase from '../utils/supabase/client';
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
   * Subscribe to real-time TipSnap comment updates
   */
  static subscribeToTipSnapComments(tipSnapId: string, onComment: (comment: any) => void) {
    if (!tipSnapId) return null;

    const subscription = supabase
      .channel(`tipsnap-comments:${tipSnapId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tipsnaps_comments',
          filter: `tipsnap_id=eq.${tipSnapId}`
        },
        (payload) => {
          console.log('New TipSnap comment:', payload);
          onComment(payload.new);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'tipsnaps_comments',
          filter: `tipsnap_id=eq.${tipSnapId}`
        },
        (payload) => {
          console.log('TipSnap comment deleted:', payload);
          onComment({ ...payload.old, _deleted: true });
        }
      )
      .subscribe();

    this.subscriptions.set(`tipsnap-comments:${tipSnapId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time TipSnap comment like updates
   */
  static subscribeToTipSnapCommentLikes(commentId: string, onLikeUpdate: (likeUpdate: any) => void) {
    if (!commentId) return null;

    const subscription = supabase
      .channel(`tipsnap-comment-likes:${commentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tipsnaps_comment_likes',
          filter: `comment_id=eq.${commentId}`
        },
        (payload) => {
          console.log('TipSnap comment like update:', payload);
          onLikeUpdate(payload);
        }
      )
      .subscribe();

    this.subscriptions.set(`tipsnap-comment-likes:${commentId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time TipSnap tip updates
   */
  static subscribeToTipSnapTips(tipSnapId: string, onTipUpdate: (tipUpdate: any) => void) {
    if (!tipSnapId) return null;

    const subscription = supabase
      .channel(`tipsnap-tips:${tipSnapId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tipsnaps_tips',
          filter: `tipsnap_id=eq.${tipSnapId}`
        },
        (payload) => {
          console.log('New TipSnap tip:', payload);
          onTipUpdate(payload.new);
        }
      )
      .subscribe();

    this.subscriptions.set(`tipsnap-tips:${tipSnapId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to real-time tip notifications for a user
   */
  static subscribeToTipSnapNotifications(userId: string, onTipNotification: (notification: any) => void) {
    if (!userId) return null;

    const subscription = supabase
      .channel(`tipsnap-notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId},type=eq.tip`
        },
        (payload) => {
          console.log('New tip notification:', payload);
          onTipNotification(payload.new);
          
          // Show celebratory tip notification
          toast.success(`💰 You received a tip on your TipSnap!`);
        }
      )
      .subscribe();

    this.subscriptions.set(`tipsnap-notifications:${userId}`, subscription);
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

  /**
   * Subscribe to profile activity (last_seen updates)
   */
  static subscribeToProfileActivity(userId: string, onUpdate: (payload: any) => void) {
    if (!userId) return null;

    const channelName = `profile-activity:${userId}`;
    const subscription = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${userId}`
        },
        (payload) => onUpdate(payload)
      )
      .subscribe();

    this.subscriptions.set(channelName, subscription);
    return subscription;
  }

  /**
   * Subscribe to subscription sales changes for a creator
   */
  static subscribeToCreatorSale(creatorId: string, onUpdate: (payload: any) => void) {
    if (!creatorId) return null;
    const channelName = `subscription-sales:${creatorId}`;
    const subscription = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subscription_sales',
          filter: `creator_id=eq.${creatorId}`
        },
        (payload) => onUpdate(payload)
      )
      .subscribe();

    this.subscriptions.set(channelName, subscription);
    return subscription;
  }

  /**
   * Subscribe to TipHighlights updates for a user
   */
  static subscribeToTipHighlights(
    userId: string,
    onHighlightUpdate: (update: any) => void
  ) {
    if (!userId) return null;

    const subscription = supabase
      .channel(`tiphighlights:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tiphighlights',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('TipHighlight update:', payload);
          onHighlightUpdate(payload);
        }
      )
      .subscribe();

    this.subscriptions.set(`tiphighlights:${userId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to TipHighlight likes updates
   */
  static subscribeToTipHighlightLikes(
    highlightId: string,
    onLikeUpdate: (update: any) => void
  ) {
    if (!highlightId) return null;

    const subscription = supabase
      .channel(`tiphighlight-likes:${highlightId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tiphighlights_likes',
          filter: `highlight_id=eq.${highlightId}`
        },
        (payload) => {
          console.log('TipHighlight like update:', payload);
          onLikeUpdate(payload);
        }
      )
      .subscribe();

    this.subscriptions.set(`tiphighlight-likes:${highlightId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to TipHighlight comments updates
   */
  static subscribeToTipHighlightComments(
    highlightId: string,
    onCommentUpdate: (update: any) => void
  ) {
    if (!highlightId) return null;

    const subscription = supabase
      .channel(`tiphighlight-comments:${highlightId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tiphighlights_comments',
          filter: `highlight_id=eq.${highlightId}`
        },
        (payload) => {
          console.log('TipHighlight comment update:', payload);
          onCommentUpdate(payload);
        }
      )
      .subscribe();

    this.subscriptions.set(`tiphighlight-comments:${highlightId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to TipHighlight tips updates
   */
  static subscribeToTipHighlightTips(
    highlightId: string,
    onTipUpdate: (update: any) => void
  ) {
    if (!highlightId) return null;

    const subscription = supabase
      .channel(`tiphighlight-tips:${highlightId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tiphighlights_tips',
          filter: `highlight_id=eq.${highlightId}`
        },
        (payload) => {
          console.log('TipHighlight tip update:', payload);
          onTipUpdate(payload);
        }
      )
      .subscribe();

    this.subscriptions.set(`tiphighlight-tips:${highlightId}`, subscription);
    return subscription;
  }

  /**
   * Subscribe to TipHighlight tip notifications for a user
   */
  static subscribeToTipHighlightNotifications(
    userId: string,
    onTipNotification: (notification: any) => void
  ) {
    if (!userId) return null;

    const subscription = supabase
      .channel(`tiphighlight-notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          // Only handle tip notifications for highlights
          if (payload.new.type === 'tip' && payload.new.metadata?.highlight_id) {
            console.log('TipHighlight tip notification:', payload);
            onTipNotification(payload.new);
            
            // Show celebratory tip notification
            toast.success(`💰 You received a tip on your highlight!`);
          }
        }
      )
      .subscribe();

    this.subscriptions.set(`tiphighlight-notifications:${userId}`, subscription);
    return subscription;
  }
}
