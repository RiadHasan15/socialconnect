"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConversationUser, ConversationSummary, ConversationDetail } from "./types";

// Mock API functions - replace with actual API calls
const mockGetListMessages = async (): Promise<ConversationSummary[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return [
    {
      id: "conv1",
      participants: [
        {
          id: "2",
          username: "alice",
          displayName: "Alice Johnson",
          avatarUrl: "https://images.unsplash.com/photo-1494790108755-2616b612b786?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
          plan: "pro",
          isCreator: true,
          monthlySubscriptionPrice: 9.99
        }
      ],
      lastMessage: {
        id: "msg1",
        content: "Hey! How's your day going?",
        timestamp: "2 hours ago",
        senderId: "2",
        type: "text"
      },
      unreadCount: 1,
      isLocked: false,
      updatedAt: new Date().toISOString()
    },
    {
      id: "conv2", 
      participants: [
        {
          id: "3",
          username: "bob",
          displayName: "Bob Smith",
          avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
          plan: "free",
          isCreator: false
        }
      ],
      lastMessage: {
        id: "msg3",
        content: "Thanks for the tip! 💖",
        timestamp: "1 day ago",
        senderId: "3",
        type: "text"
      },
      unreadCount: 0,
      isLocked: false,
      updatedAt: new Date().toISOString()
    }
  ];
};

const mockGetConversation = async ({ conversationId }: { conversationId: string }): Promise<ConversationDetail> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  
  if (conversationId === "conv1") {
    return {
      id: "conv1",
      participants: [
        {
          id: "2",
          username: "alice",
          displayName: "Alice Johnson",
          avatarUrl: "https://images.unsplash.com/photo-1494790108755-2616b612b786?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
          plan: "pro",
          isCreator: true,
          monthlySubscriptionPrice: 9.99
        }
      ],
      messages: [
        {
          id: "msg1",
          conversationId: "conv1",
          senderId: "2",
          type: "text",
          content: "Hey! How's your day going?",
          timestamp: "2:30 PM",
          status: "delivered"
        },
        {
          id: "msg2", 
          conversationId: "conv1",
          senderId: "100",
          type: "text",
          content: "Going great! Just finished a new post. How about you?",
          timestamp: "2:32 PM",
          status: "sent"
        }
      ],
      settings: {
        canMessage: true,
        isBlocked: false,
        isMuted: false
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }
  
  return {
    id: conversationId,
    participants: [
      {
        id: "3",
        username: "bob",
        displayName: "Bob Smith", 
        avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
        plan: "free",
        isCreator: false
      }
    ],
    messages: [
      {
        id: "msg3",
        conversationId: conversationId,
        senderId: "3",
        type: "text",
        content: "Thanks for the tip! 💖",
        timestamp: "Yesterday",
        status: "delivered"
      }
    ],
    settings: {
      canMessage: true,
      isBlocked: false,
      isMuted: false
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
};

const mockPostSend = async ({ recipientId, content }: { recipientId: string; content: string }) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200));
  
  // Simulate success
  return { success: true };
};

export const useMessageList = () => {
  return useQuery({
    queryKey: ["messages", "list"],
    queryFn: mockGetListMessages,
    placeholderData: [],
  });
};

export const useConversation = (conversationId: string | null) => {
  return useQuery({
    queryKey: ["messages", "conversation", conversationId],
    queryFn: () => mockGetConversation({ conversationId: conversationId! }),
    enabled: !!conversationId,
  });
};

export const useSendMessage = (conversationId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: mockPostSend,
    onSuccess: () => {
      // Invalidate both the specific conversation and the list of conversations
      if (conversationId) {
        queryClient.invalidateQueries({ queryKey: ["messages", "conversation", conversationId] });
      }
      queryClient.invalidateQueries({ queryKey: ["messages", "list"] });
    },
    onError: (error) => {
      toast.error("Failed to send message.", {
        description: error instanceof Error ? error.message : "An unknown error occurred.",
      });
    },
  });
};