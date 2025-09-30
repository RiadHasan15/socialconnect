// User plan types
export type UserPlan = 'free' | 'pro' | 'elite';

// Message types
export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'file' | 'tip';

export type MessageStatus = 'sent' | 'delivered' | 'read';

// Base user interface for conversations
export interface ConversationUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  plan: UserPlan;
  isOnline?: boolean;
  lastSeen?: string;
  // Creator-specific fields
  isCreator: boolean;
  monthlySubscriptionPrice?: number;
  location?: string;
  isVerified?: boolean;
}

// Message interface
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  content: string;
  mediaUrl?: string;
  mediaType?: string;
  thumbnailUrl?: string;
  timestamp: string;
  status: MessageStatus;
  isEdited?: boolean;
  replyToMessageId?: string;
  replyTo?: {
    id: string;
    content: string;
    senderId: string;
  };
  reactions?: Array<{
    emoji: string;
    user_id: string;
  }>;
  tipAmount?: number;
}

// Conversation summary for message list
export interface ConversationSummary {
  id: string;
  participants: ConversationUser[];
  lastMessage?: {
    id: string;
    content: string;
    timestamp: string;
    senderId: string;
    type: MessageType;
  };
  unreadCount: number;
  isPinned?: boolean;
  isArchived?: boolean;
  updatedAt: string;
  // Paywall related
  isLocked: boolean;
  requiredPlan?: UserPlan;
}

// Detailed conversation data
export interface ConversationDetail {
  id: string;
  participants: ConversationUser[];
  messages: Message[];
  isTyping?: {
    userId: string;
    timestamp: string;
  }[];
  settings?: {
    canMessage: boolean;
    requiredPlan?: UserPlan;
    isBlocked: boolean;
    isMuted: boolean;
  };
  isLocked?: boolean;
  requiredPlan?: UserPlan;
  unlockPrice?: number;
  createdAt?: string;
  updatedAt?: string;
}

// Typing indicator
export interface TypingIndicator {
  id: string;
  conversationId: string;
  userId: string;
  userName: string;
  isTyping: boolean;
  updatedAt: string;
}

// Message draft for composing
export interface MessageDraft {
  conversationId: string;
  content: string;
  type: MessageType;
  mediaUrl?: string;
  replyToMessageId?: string;
}

// Paywall context for conversations
export interface ConversationPaywall {
  isLocked: boolean;
  requiredPlan: UserPlan;
  unlockPrice?: number;
  reason: 'creator_settings' | 'plan_required' | 'subscription_required';
}

// Social media link types
export interface SocialLinks {
  website?: string;
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  twitter?: string;
}

// Extended user profile for detailed views
export interface UserProfile extends ConversationUser {
  bio?: string;
  socialLinks?: SocialLinks;
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
  tipCount?: number;
  totalEarnings?: number;
  joinedAt: string;
  interests?: string[];
  lookingFor?: string[];
  pronouns?: string;
}