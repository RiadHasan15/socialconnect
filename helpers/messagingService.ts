import supabase from '../utils/supabase/client';
import { notificationService, NotificationService } from './notificationService';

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
        p_user1_id: user1Id,
        p_user2_id: user2Id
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

    if (!conversationId || !senderId || !content) {
      throw new Error('conversationId, senderId, and content are required');
    }
    try {
      if (!conversationId || !senderId || !content) {
        throw new Error('conversationId, senderId, and content are required');
      }
      const insertObj: any = {
        conversation_id: conversationId,
        sender_id: senderId,
        content,
        message_type: messageType,
      };
      if (attachmentUrl) insertObj.attachment_url = attachmentUrl;
      if (attachmentFilename) insertObj.attachment_filename = attachmentFilename;
      if (typeof attachmentSize !== 'undefined') insertObj.attachment_size = attachmentSize;

      const { data, error } = await supabase
        .from('messages')
        .insert(insertObj)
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
      const safeMessage = {
        ...data,
        message_type: (data as any).message_type || messageType,
        is_spam: (data as any).is_spam === null || typeof (data as any).is_spam === 'undefined' ? false : (data as any).is_spam,
        created_at: (data as any).created_at ?? '',
        read_at: (data as any).read_at === null ? undefined : (data as any).read_at,
        sender: data.sender ? { ...data.sender, avatar_url: data.sender.avatar_url === null ? '' : data.sender.avatar_url } : undefined,
      };
      await this.sendNotificationToRecipient(safeMessage, conversationId, senderId);
      return safeMessage;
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

      // Create database notification
      await NotificationService.createNotification(
        recipientId,
        'message',
        isNewConversation ? `New conversation from ${senderName}` : `New message from ${senderName}`,
        messageContent,
        {
          conversationId,
          senderId,
          messageId: message.id,
          isNewConversation
        }
      );

      // Send appropriate browser notification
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
        .select('*')
        .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Error fetching conversations:', error);
        throw error;
      }

      // Get other participant info, last message, and unread counts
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

          // Get last message if last_message_id exists
          let lastMessage: any = null;
          if (conv.last_message_id) {
            const { data: lastMsg } = await supabase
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
              .eq('id', conv.last_message_id)
              .single();
            lastMessage = lastMsg;
          }

          // Get unread count - messages that don't have read status for this user
          const { data: unreadMessages } = await supabase
            .from('messages')
            .select(`
              id,
              message_read_status!left (
                user_id,
                read_at
              )
            `)
            .eq('conversation_id', conv.id)
            .eq('sender_id', otherParticipantId)
            .eq('is_spam', false);

          const unreadCount = unreadMessages?.filter((message: any) => {
            const hasReadStatus = message.message_read_status &&
                                 message.message_read_status.some((status: any) => status.user_id === userId);
            return !hasReadStatus;
          }).length || 0;

          return {
            ...conv,
            other_participant: otherParticipant,
            last_message: lastMessage,
            unread_count: unreadCount || 0
          };
        })
      );

      // Map last_message_id: null to undefined for Conversation type
      return conversationsWithDetails.map(conv => ({
        ...conv,
        last_message_id: conv.last_message_id === null ? undefined : conv.last_message_id,
        created_at: conv.created_at === null ? '' : conv.created_at,
        updated_at: conv.updated_at === null ? '' : conv.updated_at,
        last_message: Array.isArray(conv.last_message) && conv.last_message.length > 0
          ? (() => {
              const msg = conv.last_message[0];
              return {
                id: typeof msg.id === 'string' ? msg.id : '',
                conversation_id: typeof msg.conversation_id === 'string' ? msg.conversation_id : '',
                sender_id: typeof msg.sender_id === 'string' ? msg.sender_id : '',
                message_type: 'text',
                is_spam: msg.is_spam === null || typeof msg.is_spam === 'undefined' ? false : Boolean(msg.is_spam),
                created_at: typeof msg.created_at === 'string' ? msg.created_at : '',
                content: typeof msg.content === 'string' ? msg.content : undefined,
                read_at: typeof msg.read_at === 'string' ? msg.read_at : undefined,
                sender: msg.sender ? {
                  id: typeof msg.sender.id === 'string' ? msg.sender.id : '',
                  username: typeof msg.sender.username === 'string' ? msg.sender.username : '',
                  display_name: typeof msg.sender.display_name === 'string' ? msg.sender.display_name : '',
                  avatar_url: typeof msg.sender.avatar_url === 'string' ? msg.sender.avatar_url : '',
                } : undefined,
              };
            })()
          : undefined,
        other_participant: conv.other_participant === null
          ? undefined
          : {
              ...conv.other_participant,
              avatar_url: conv.other_participant.avatar_url === null ? '' : conv.other_participant.avatar_url,
            },
      }));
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

      // Ensure each message has message_type (fallback to empty string if missing)
      return (data || []).map((msg: any) => ({
        ...msg,
        message_type: typeof msg.message_type === 'string' ? msg.message_type : '',
      }));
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
      // First get conversations where user is a participant
      const { data: userConversations, error: convError } = await supabase
        .from('conversations')
        .select('id')
        .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`);

      if (convError) {
        console.error('Error fetching user conversations:', convError);
        throw convError;
      }

      if (!userConversations || userConversations.length === 0) {
        return [];
      }

      const conversationIds = userConversations.map(conv => conv.id);

      // Now get spam messages from those conversations
      const { data, error } = await supabase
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
        .eq('is_spam', true)
        .in('conversation_id', conversationIds)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching spam messages:', error);
        throw error;
      }

      // Ensure each message has message_type (fallback to empty string if missing)
      return (data || []).map((msg: any) => ({
        ...msg,
        message_type: typeof msg.message_type === 'string' ? msg.message_type : '',
      }));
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
        .select(`
          id,
          message_read_status!left (
            user_id,
            read_at
          )
        `)
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId)
        .eq('is_spam', false);

      if (unreadMessages && unreadMessages.length > 0) {
        // Filter to only messages that don't have read status for this user
        const messagesToMark = unreadMessages.filter((message: any) => {
          const hasReadStatus = message.message_read_status &&
                               message.message_read_status.some((status: any) => status.user_id === userId);
          return !hasReadStatus;
        });

        // Mark messages as read using message_read_status table
        for (const message of messagesToMark) {
          await supabase
            .from('message_read_status')
            .upsert({
              message_id: message.id,
              user_id: userId,
              read_at: new Date().toISOString()
            });
        }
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
          const conversationId = payload.new && typeof payload.new === 'object' && 'id' in payload.new ? payload.new.id : null;
          if (conversationId) {
            const updatedConversation = conversations.find(c => c.id === conversationId);
            if (updatedConversation) {
              onConversationUpdate(updatedConversation);
            }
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
      console.log('🔍 Getting unread count for user:', userId);
      
      // First, get all conversations for the user
      const { data: conversations, error: conversationsError } = await supabase
        .from('conversations')
        .select('id')
        .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`);

      if (conversationsError) {
        console.error('Error fetching conversations:', conversationsError);
        return 0;
      }

      if (!conversations || conversations.length === 0) {
        console.log('✅ No conversations found for user');
        return 0;
      }

      console.log('📋 Found conversations:', conversations.length);
      const conversationIds = conversations.map(c => c.id);

      // Get all messages in these conversations that are not from the current user
      const { data: messages, error: messagesError } = await supabase
        .from('messages')
        .select(`
          id,
          sender_id,
          message_read_status!left (
            user_id,
            read_at
          )
        `)
        .in('conversation_id', conversationIds)
        .neq('sender_id', userId)
        .eq('is_spam', false); // Exclude spam messages

      if (messagesError) {
        console.error('Error fetching messages:', messagesError);
        return 0;
      }

      if (!messages || messages.length === 0) {
        console.log('✅ No messages found for user');
        return 0;
      }

      console.log('📨 Found messages (not from user):', messages.length);

      // Count messages that don't have a read status for the current user
      const unreadMessages = messages.filter((message: any) => {
        const hasReadStatus = message.message_read_status && 
                             message.message_read_status.some((status: any) => status.user_id === userId);
        return !hasReadStatus;
      });

      const unreadCount = unreadMessages.length;
      console.log('🔍 Unread messages found:', unreadCount, 'out of', messages.length, 'total messages');
      
      // Log details about unread messages for debugging
      if (unreadCount > 0) {
        console.log('📋 Unread message details:');
        unreadMessages.forEach((msg, index) => {
          console.log(`  ${index + 1}. Message ID: ${msg.id}, Sender: ${msg.sender_id}, Read Status:`, msg.message_read_status);
        });
      }
      
      return unreadCount;
    } catch (error) {
      console.error('Error in getUnreadCount:', error);
      return 0;
    }
  }
}
