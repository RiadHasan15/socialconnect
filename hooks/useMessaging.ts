import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../helpers/useAuth';
import { MessagingService, Message, Conversation } from '../helpers/messagingService';
import { AdminMessageService } from '../helpers/adminMessageService';
import { useNotifications } from './useNotifications';

export const useMessaging = () => {
  const auth = useAuth();
  const user = auth?.user;
  const { showMessageNotification, showConversationNotification } = useNotifications();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [adminConversations, setAdminConversations] = useState<Conversation[]>([]);
  const [spamMessages, setSpamMessages] = useState<Message[]>([]);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [currentMessages, setCurrentMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load user's conversations
  const loadConversations = useCallback(async () => {
    if (!user?.id) return;

    setIsLoading(true);
    setError(null);
    try {
      const userConversations = await MessagingService.getUserConversations(user.id);
      setConversations(userConversations);
      
      // Load admin conversations
      const adminConvs = await AdminMessageService.getUserAdminConversations(user.id);
      setAdminConversations(adminConvs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // Load spam messages
  const loadSpamMessages = useCallback(async () => {
    if (!user?.id) return;

    try {
      const spam = await MessagingService.getSpamMessages(user.id);
      setSpamMessages(spam);
    } catch (err) {
      console.error('Failed to load spam messages:', err);
    }
  }, [user?.id]);

  // Load messages for a conversation
  const loadConversationMessages = useCallback(async (conversationId: string, includeSpam: boolean = false) => {
    if (!user?.id) return;

    setIsLoading(true);
    setError(null);
    try {
      const messages = await MessagingService.getConversationMessages(conversationId, user.id, includeSpam);
      setCurrentMessages(messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // Send a message
  const sendMessage = useCallback(async (
    conversationId: string,
    content?: string,
    messageType: 'text' | 'image' | 'video' | 'file' = 'text',
    attachmentUrl?: string,
    attachmentFilename?: string,
    attachmentSize?: number
  ) => {
    if (!user?.id) return;

    try {
      const newMessage = await MessagingService.sendMessage(
        conversationId,
        user.id,
        content,
        messageType,
        attachmentUrl,
        attachmentFilename,
        attachmentSize
      );

      // Add message to current messages
      setCurrentMessages(prev => [...prev, newMessage]);

      // Update conversation in list
      setConversations(prev => 
        prev.map(conv => 
          conv.id === conversationId 
            ? { ...conv, last_message: newMessage, updated_at: newMessage.created_at }
            : conv
        )
      );

      return newMessage;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
      throw err;
    }
  }, [user?.id]);

  // Start a new conversation
  const startConversation = useCallback(async (otherUserId: string) => {
    if (!user?.id) return;

    try {
      const conversationId = await MessagingService.getOrCreateConversation(user.id, otherUserId);
      
      // Reload conversations and select the new one using a fresh list
      const latestConversations = await MessagingService.getUserConversations(user.id);
      setConversations(latestConversations);
      const newConversation = latestConversations.find(c => c.id === conversationId) || null;
      if (newConversation) {
        setCurrentConversation(newConversation);
        await loadConversationMessages(conversationId);
      } else {
        // Fallback: ensure at least list is refreshed
        await loadConversations();
      }

      return conversationId;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start conversation');
      throw err;
    }
  }, [user?.id, conversations, loadConversations, loadConversationMessages]);

  // Select a conversation
  const selectConversation = useCallback(async (conversation: Conversation) => {
    setCurrentConversation(conversation);
    await loadConversationMessages(conversation.id);
  }, [loadConversationMessages]);

  // Delete a message
  const deleteMessage = useCallback(async (messageId: string) => {
    if (!user?.id) return;

    try {
      await MessagingService.deleteMessage(messageId, user.id);
      setCurrentMessages(prev => prev.filter(msg => msg.id !== messageId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete message');
    }
  }, [user?.id]);

  // Move message from spam to inbox
  const moveFromSpam = useCallback(async (messageId: string) => {
    try {
      await MessagingService.moveFromSpam(messageId);
      setSpamMessages(prev => prev.filter(msg => msg.id !== messageId));
      // Reload conversations to update the conversation list
      await loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move message from spam');
    }
  }, [loadConversations]);

  // Move message to spam
  const moveToSpam = useCallback(async (messageId: string) => {
    try {
      await MessagingService.moveToSpam(messageId);
      setCurrentMessages(prev => prev.filter(msg => msg.id !== messageId));
      // Reload spam messages
      await loadSpamMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move message to spam');
    }
  }, [loadSpamMessages]);

  // Load initial data
  useEffect(() => {
    if (user?.id) {
      loadConversations();
      loadSpamMessages();
    }
  }, [user?.id, loadConversations, loadSpamMessages]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user?.id || !currentConversation) return;

    const subscription = MessagingService.subscribeToMessages(
      currentConversation.id,
      (newMessage) => {
        setCurrentMessages(prev => [...prev, newMessage]);
        
        // Show notification for new messages (only if not from current user)
        if (newMessage.sender_id !== user?.id) {
          const senderName = newMessage.sender?.display_name || newMessage.sender?.username || 'Unknown User';
          const messageContent = newMessage.content || 
            (newMessage.message_type === 'image' ? '📷 Image' : 
             newMessage.message_type === 'video' ? '🎥 Video' : 
             newMessage.message_type === 'file' ? '📎 File' : 'Message');
          
          showMessageNotification(senderName, messageContent, currentConversation.id);
        }
      },
      (updatedMessage) => {
        setCurrentMessages(prev => 
          prev.map(msg => msg.id === updatedMessage.id ? updatedMessage : msg)
        );
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id, currentConversation]);

  // Set up conversation list subscription
  useEffect(() => {
    if (!user?.id) return;

    const subscription = MessagingService.subscribeToConversations(
      user.id,
      (updatedConversation) => {
        setConversations(prev => {
          const existingConv = prev.find(conv => conv.id === updatedConversation.id);
          
          // If this is a new conversation, show notification
          if (!existingConv && updatedConversation.last_message) {
            const senderName = updatedConversation.other_participant?.display_name || 
                              updatedConversation.other_participant?.username || 'Unknown User';
            const messageContent = updatedConversation.last_message.content || 
              (updatedConversation.last_message.message_type === 'image' ? '📷 Image' : 
               updatedConversation.last_message.message_type === 'video' ? '🎥 Video' : 
               updatedConversation.last_message.message_type === 'file' ? '📎 File' : 'Message');
            
            showConversationNotification(senderName, messageContent, updatedConversation.id);
          }
          
          return prev.map(conv => 
            conv.id === updatedConversation.id ? updatedConversation : conv
          );
        });
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id]);

  return {
    // State
    conversations,
    adminConversations,
    spamMessages,
    currentConversation,
    currentMessages,
    isLoading,
    error,

    // Actions
    loadConversations,
    loadSpamMessages,
    loadConversationMessages,
    sendMessage,
    startConversation,
    selectConversation,
    deleteMessage,
    moveFromSpam,
    moveToSpam,

    // Utilities
    clearError: () => setError(null),
    clearCurrentConversation: () => {
      setCurrentConversation(null);
      setCurrentMessages([]);
    }
  };
};
