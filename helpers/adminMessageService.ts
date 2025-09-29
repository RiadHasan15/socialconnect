import supabase from '../utils/supabase/client';
import { MessagingService } from './messagingService';

export interface AdminMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: 'admin_notification' | 'user_reply';
  admin_data?: {
    post_id?: string;
    rejection_reason?: string;
    admin_notes?: string;
    notification_type: 'post_rejection' | 'general' | 'warning' | 'info';
  };
  created_at: string;
  read_at?: string;
}

export class AdminMessageService {
  private static readonly ADMIN_CONVERSATION_PREFIX = 'admin_';
  
  /**
   * Create an admin-to-user conversation
   */
  static async createAdminConversation(userId: string): Promise<string> {
    try {
      // Create a special conversation ID for admin messages
      const adminConversationId = `${this.ADMIN_CONVERSATION_PREFIX}${userId}`;
      
      // Check if admin conversation already exists
      const { data: existingConv } = await supabase
        .from('conversations')
        .select('id')
        .eq('id', adminConversationId)
        .single();
      
      if (existingConv) {
        return adminConversationId;
      }
      
      // Create admin conversation
      const { data: conversation, error } = await supabase
        .from('conversations')
        .insert({
          id: adminConversationId,
          participant1_id: userId,
          participant2_id: userId, // Special case: same user for admin conversations
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) {
        console.error('Error creating admin conversation:', error);
        throw error;
      }
      
      return conversation.id;
    } catch (error) {
      console.error('Error in createAdminConversation:', error);
      throw error;
    }
  }
  
  /**
   * Send admin notification to user
   */
  static async sendAdminNotification(
    userId: string,
    content: string,
    adminData: {
      post_id?: string;
      rejection_reason?: string;
      admin_notes?: string;
      notification_type: 'post_rejection' | 'general' | 'warning' | 'info';
    }
  ): Promise<boolean> {
    try {
      // Get or create admin conversation
      const conversationId = await this.createAdminConversation(userId);
      
      // Send the admin message
      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId, // This will be handled specially in the UI
          content: content,
          message_type: 'admin_notification',
          admin_data: adminData,
          created_at: new Date().toISOString()
        });
      
      if (error) {
        console.error('Error sending admin notification:', error);
        return false;
      }
      
      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
      
      return true;
    } catch (error) {
      console.error('Error in sendAdminNotification:', error);
      return false;
    }
  }
  
  /**
   * Send post rejection notification
   */
  static async sendPostRejectionNotification(
    userId: string,
    postId: string,
    rejectionReason: string,
    adminNotes?: string
  ): Promise<boolean> {
    const content = `Your post has been rejected.\n\nReason: ${rejectionReason}${adminNotes ? `\n\nAdmin Notes: ${adminNotes}` : ''}`;
    
    return this.sendAdminNotification(userId, content, {
      post_id: postId,
      rejection_reason: rejectionReason,
      admin_notes: adminNotes,
      notification_type: 'post_rejection'
    });
  }
  
  /**
   * Get admin conversations for a user
   */
  static async getUserAdminConversations(userId: string): Promise<any[]> {
    try {
      const adminConversationId = `${this.ADMIN_CONVERSATION_PREFIX}${userId}`;
      
      const { data: conversation, error } = await supabase
        .from('conversations')
        .select(`
          *,
          last_message:messages!conversations_last_message_id_fkey (
            *,
            sender:profiles!messages_sender_id_fkey (
              id,
              username,
              display_name,
              avatar_url
            )
          )
        `)
        .eq('id', adminConversationId)
        .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error fetching admin conversation:', error);
        return [];
      }
      
      if (!conversation) {
        return [];
      }
      
      // Transform the conversation to show as admin conversation
      return [{
        ...conversation,
        is_admin_conversation: true,
        other_participant: {
          id: 'admin',
          username: 'admin',
          display_name: 'Admin',
          avatar_url: '/admin-avatar.png' // You can add a special admin avatar
        },
        unread_count: await this.getAdminUnreadCount(userId)
      }];
    } catch (error) {
      console.error('Error in getUserAdminConversations:', error);
      return [];
    }
  }
  
  /**
   * Get admin unread count for user
   */
  static async getAdminUnreadCount(userId: string): Promise<number> {
    try {
      const adminConversationId = `${this.ADMIN_CONVERSATION_PREFIX}${userId}`;
      
      const { data: messages, error } = await supabase
        .from('messages')
        .select(`
          id,
          message_read_status!left (
            user_id,
            read_at
          )
        `)
        .eq('conversation_id', adminConversationId)
        .eq('message_type', 'admin_notification')
        .eq('is_spam', false);
      
      if (error) {
        console.error('Error fetching admin messages:', error);
        return 0;
      }
      
      if (!messages || messages.length === 0) {
        return 0;
      }
      
      // Count unread admin messages
      const unreadCount = messages.filter((message: any) => {
        const hasReadStatus = message.message_read_status &&
                             message.message_read_status.some((status: any) => status.user_id === userId);
        return !hasReadStatus;
      }).length;
      
      return unreadCount;
    } catch (error) {
      console.error('Error in getAdminUnreadCount:', error);
      return 0;
    }
  }
  
  /**
   * Mark admin messages as read
   */
  static async markAdminMessagesAsRead(userId: string): Promise<boolean> {
    try {
      const adminConversationId = `${this.ADMIN_CONVERSATION_PREFIX}${userId}`;
      
      // Get unread admin messages
      const { data: unreadMessages, error: messagesError } = await supabase
        .from('messages')
        .select(`
          id,
          message_read_status!left (
            user_id,
            read_at
          )
        `)
        .eq('conversation_id', adminConversationId)
        .eq('message_type', 'admin_notification')
        .eq('is_spam', false);
      
      if (messagesError) {
        console.error('Error fetching admin messages:', messagesError);
        return false;
      }
      
      if (!unreadMessages || unreadMessages.length === 0) {
        return true;
      }
      
      // Mark messages as read
      for (const message of unreadMessages) {
        const hasReadStatus = message.message_read_status &&
                             message.message_read_status.some((status: any) => status.user_id === userId);
        
        if (!hasReadStatus) {
          await supabase
            .from('message_read_status')
            .upsert({
              message_id: message.id,
              user_id: userId,
              read_at: new Date().toISOString()
            });
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error in markAdminMessagesAsRead:', error);
      return false;
    }
  }
  
  /**
   * Check if a conversation is an admin conversation
   */
  static isAdminConversation(conversationId: string): boolean {
    return conversationId.startsWith(this.ADMIN_CONVERSATION_PREFIX);
  }
  
  /**
   * Get admin conversation ID for a user
   */
  static getAdminConversationId(userId: string): string {
    return `${this.ADMIN_CONVERSATION_PREFIX}${userId}`;
  }
}
