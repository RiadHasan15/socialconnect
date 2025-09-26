import { supabase } from './_publicConfigs';
import { notificationService } from './notificationService';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content?: string;
  message_type: 'text' | 'image' | 'video' | 'file';
  attachment_url?: string;
  attachment_filename?: string;
  attachment_size?: number;
  is_spam: boolean;
  created_at: string;
  read_at?: string;
  sender?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string;
  };
}

export interface Conversation {
  id: string;
  participant1_id: string;
  participant2_id: string;
  last_message_id?: string;
  created_at: string;
  updated_at: string;
  last_message?: Message;
  other_participant?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string;
  };
  unread_count?: number;
}

export interface MessageReadStatus {
  id: string;
  message_id: string;
  user_id: string;
  read_at: string;
}

export class MessagingService {
  /**
   * Get or create a conversation between two users
   */
  static async getOrCreateConversation(user1Id: string, user2Id: string): Promise<string> {
    try {
      const { data, error } = await supabase.rpc('get_or_create_conversation', {
        user1_id: user1Id,
        user2_id: user2Id
      });

      if (error) {
        console.error('Error creating/getting conversation:', error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error in getOrCreateConversation:', error);
      throw error;
    }
  }

  /**
   * Send a message
   */
  static async sendMessage(
    conversationId: string,
    senderId: string,
    content?: string,
    messageType: 'text' | 'image' | 'video' | 'file' = 'text',
    attachmentUrl?: string,
    attachmentFilename?: string,
    attachmentSize?: number
  ): Promise<Message> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: senderId,
          content,
          message_type: messageType,
          attachment_url: attachmentUrl,
          attachment_filename: attachmentFilename,
          attachment_size: attachmentSize
        })
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .single();

      if (error) {
        console.error('Error sending message:', error);
        throw error;
      }

      // Send notification to recipient (if not the sender)
      await this.sendNotificationToRecipient(data, conversationId, senderId);

      return data;
    } catch (error) {
      console.error('Error in sendMessage:', error);
      throw error;
    }
  }

  /**
   * Send notification to message recipient
   */
  private static async sendNotificationToRecipient(
    message: Message, 
    conversationId: string, 
    senderId: string
  ): Promise<void> {
    try {
      // Get conversation details to find recipient
      const { data: conversation, error: convError } = await supabase
        .from('conversations')
        .select(`
          participant1_id,
          participant2_id,
          participant1:profiles!conversations_participant1_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          ),
          participant2:profiles!conversations_participant2_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .eq('id', conversationId)
        .single();

      if (convError || !conversation) {
        console.error('Error fetching conversation for notification:', convError);
        return;
      }

      // Determine recipient
      const recipientId = conversation.participant1_id === senderId 
        ? conversation.participant2_id 
        : conversation.participant1_id;

      const recipient = conversation.participant1_id === senderId 
        ? conversation.participant2 
        : conversation.participant1;

      if (!recipient) {
        console.error('Recipient not found for notification');
        return;
      }

      // Check if user has notifications enabled
      const notificationSettings = localStorage.getItem('notificationSettings');
      let settings = {
        messageNotifications: true,
        conversationNotifications: true,
        soundEnabled: true
      };

      if (notificationSettings) {
        try {
          settings = { ...settings, ...JSON.parse(notificationSettings) };
        } catch (error) {
          console.error('Error parsing notification settings:', error);
        }
      }

      // Only send notification if enabled
      if (!settings.messageNotifications) {
        return;
      }

      // Check if this is a new conversation (first message)
      const { data: messageCount, error: countError } = await supabase
        .from('messages')
        .select('id', { count: 'exact' })
        .eq('conversation_id', conversationId);

      if (countError) {
        console.error('Error checking message count:', countError);
        return;
      }

      const isNewConversation = (messageCount?.length || 0) <= 1;
      const senderName = message.sender?.display_name || message.sender?.username || 'Unknown User';
      const messageContent = message.content || 
        (message.message_type === 'image' ? '📷 Image' : 
         message.message_type === 'video' ? '🎥 Video' : 
         message.message_type === 'file' ? '📎 File' : 'Message');

      // Send appropriate notification
      if (isNewConversation && settings.conversationNotifications) {
        await notificationService.showConversationNotification(
          senderName,
          messageContent,
          conversationId
        );
      } else if (!isNewConversation) {
        await notificationService.showMessageNotification(
          senderName,
          messageContent,
          conversationId
        );
      }

    } catch (error) {
      console.error('Error sending notification:', error);
      // Don't throw error - notification failure shouldn't break message sending
    }
  }

  /**
   * Get all conversations for a user
   */
  static async getUserConversations(userId: string): Promise<Conversation[]> {
    try {
      const { data, error } = await supabase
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
        .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error fetching conversations:', error);
        throw error;
      }

      // Get other participant info and unread counts
      const conversationsWithDetails = await Promise.all(
        (data || []).map(async (conv) => {
          const otherParticipantId = conv.participant1_id === userId 
            ? conv.participant2_id 
            : conv.participant1_id;

          // Get other participant info
          const { data: otherParticipant } = await supabase
            .from('profiles')
            .select('id, username, display_name, avatar_url')
            .eq('id', otherParticipantId)
            .single();

          // Get unread count
          const { count: unreadCount } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id)
            .eq('sender_id', otherParticipantId)
            .eq('is_spam', false)
            .is('read_at', null);

          return {
            ...conv,
            other_participant: otherParticipant,
            unread_count: unreadCount || 0
          };
        })
      );

      return conversationsWithDetails;
    } catch (error) {
      console.error('Error in getUserConversations:', error);
      throw error;
    }
  }

  /**
   * Get messages in a conversation
   */
  static async getConversationMessages(
    conversationId: string,
    userId: string,
    includeSpam: boolean = false
  ): Promise<Message[]> {
    try {
      let query = supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      // Filter out spam messages unless specifically requested
      if (!includeSpam) {
        query = query.eq('is_spam', false);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching messages:', error);
        throw error;
      }

      // Mark messages as read
      await this.markMessagesAsRead(conversationId, userId);

      return data || [];
    } catch (error) {
      console.error('Error in getConversationMessages:', error);
      throw error;
    }
  }

  /**
   * Get spam messages for a user
   */
  static async getSpamMessages(userId: string): Promise<Message[]> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          ),
          conversation:conversations!messages_conversation_id_fkey (
            id,
            participant1_id,
            participant2_id
          )
        `)
        .eq('is_spam', true)
        .or(`conversation.participant1_id.eq.${userId},conversation.participant2_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching spam messages:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getSpamMessages:', error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  static async markMessagesAsRead(conversationId: string, userId: string): Promise<void> {
    try {
      // Get unread messages in this conversation
      const { data: unreadMessages } = await supabase
        .from('messages')
        .select('id')
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId)
        .is('read_at', null);

      if (unreadMessages && unreadMessages.length > 0) {
        // Update read_at timestamp
        await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .in('id', unreadMessages.map(m => m.id));

        // Insert read status records
        const readStatusRecords = unreadMessages.map(message => ({
          message_id: message.id,
          user_id: userId
        }));

        await supabase
          .from('message_read_status')
          .insert(readStatusRecords);
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }

  /**
   * Delete a message
   */
  static async deleteMessage(messageId: string, userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId)
        .eq('sender_id', userId);

      if (error) {
        console.error('Error deleting message:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error in deleteMessage:', error);
      throw error;
    }
  }

  /**
   * Move message from spam to inbox
   */
  static async moveFromSpam(messageId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_spam: false })
        .eq('id', messageId);

      if (error) {
        console.error('Error moving message from spam:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error in moveFromSpam:', error);
      throw error;
    }
  }

  /**
   * Move message to spam
   */
  static async moveToSpam(messageId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_spam: true })
        .eq('id', messageId);

      if (error) {
        console.error('Error moving message to spam:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error in moveToSpam:', error);
      throw error;
    }
  }

  /**
   * Subscribe to real-time message updates
   */
  static subscribeToMessages(
    conversationId: string,
    onNewMessage: (message: Message) => void,
    onMessageUpdate: (message: Message) => void
  ) {
    return supabase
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
          onNewMessage(payload.new as Message);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          onMessageUpdate(payload.new as Message);
        }
      )
      .subscribe();
  }

  /**
   * Subscribe to conversation updates
   */
  static subscribeToConversations(
    userId: string,
    onConversationUpdate: (conversation: Conversation) => void
  ) {
    return supabase
      .channel(`conversations:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participant1_id=eq.${userId},participant2_id=eq.${userId}`
        },
        async (payload) => {
          // Fetch updated conversation with details
          const conversations = await this.getUserConversations(userId);
          const updatedConversation = conversations.find(c => c.id === payload.new.id);
          if (updatedConversation) {
            onConversationUpdate(updatedConversation);
          }
        }
      )
      .subscribe();
  }

  /**
   * Get total unread message count for a user across all conversations
   */
  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          id,
          participant1_id,
          participant2_id,
          messages!inner (
            id,
            sender_id,
            created_at,
            message_read_status!left (
              user_id,
              read_at
            )
          )
        `)
        .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`);

      if (error) {
        console.error('Error fetching unread count:', error);
        return 0;
      }

      if (!data) return 0;

      let totalUnread = 0;

      for (const conversation of data) {
        // Get messages that are not from the current user and not read by the current user
        const unreadMessages = conversation.messages.filter((message: any) => {
          return message.sender_id !== userId && 
                 (!message.message_read_status || 
                  !message.message_read_status.some((status: any) => status.user_id === userId));
        });

        totalUnread += unreadMessages.length;
      }

      return totalUnread;
    } catch (error) {
      console.error('Error in getUnreadCount:', error);
      return 0;
    }
  }
}
