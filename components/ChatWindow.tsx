"use client";

import { useState, useRef, useEffect } from "react";
import { useConversation, useSendMessage } from "../helpers/useMessages";
import { useAuth } from "../helpers/useAuth";
import { ConversationUser } from "../helpers/types";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { Input } from "./Input";
import { Skeleton } from "./Skeleton";
import { SubscriptionModal } from "./SubscriptionModal";
import { Send, ArrowLeft, Lock, Crown, Check } from "lucide-react";
import { getFeatureAvailability } from "../helpers/UserPlanUtils";
import { toast } from "sonner";
import styles from "./ChatWindow.module.css";

interface ChatWindowProps {
  conversationId: string;
  onBack: () => void;
  className?: string;
}

const ChatSkeleton = () => (
  <div className={styles.container}>
    <div className={styles.header}>
      <Skeleton style={{ width: '24px', height: '24px' }} />
      <Skeleton style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
      <div className={styles.headerInfo}>
        <Skeleton style={{ width: '120px', height: '1rem' }} />
        <Skeleton style={{ width: '80px', height: '0.8rem', marginTop: '0.25rem' }} />
      </div>
    </div>
    <div className={styles.messageList}>
      {/* Skeleton messages */}
    </div>
    <div className={styles.inputArea}>
      <Skeleton style={{ flex: 1, height: '40px' }} />
      <Skeleton style={{ width: '40px', height: '40px' }} />
    </div>
  </div>
);

export const ChatWindow = ({ conversationId, onBack, className }: ChatWindowProps) => {
  const { user: currentUser, checkSubscription } = useAuth();
  const [newMessage, setNewMessage] = useState("");
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isFetching, error } = useConversation(conversationId);
  const sendMessageMutation = useSendMessage(conversationId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() && conversation) {
      sendMessageMutation.mutate({
        recipientId: conversation.participants[0].id,
        content: newMessage.trim(),
      });
      setNewMessage("");
    }
  };

  if (isFetching) {
    return <ChatSkeleton />;
  }

  if (error || !conversation || !currentUser) {
    return (
      <div className={styles.errorState}>
        <p>Could not load conversation.</p>
      </div>
    );
  }

  // Check if the other user is a creator and subscription status
  const otherUser: ConversationUser = conversation.participants[0]; // Assuming first participant is the other user
  const isCreator = otherUser.isCreator || false;
  const subscriptionInfo = isCreator ? checkSubscription(parseInt(otherUser.id)) : null;
  const isSubscribed = subscriptionInfo?.isSubscribed || false;

  // Determine if user can message
  const hasBasicMessaging = getFeatureAvailability(currentUser.plan, "messaging");
  const canMessageCreator = !isCreator || isSubscribed; // Can message if not a creator or if subscribed
  const canMessage = hasBasicMessaging && canMessageCreator;

  const handleSubscriptionSuccess = () => {
    setShowSubscriptionModal(false);
    toast.success("Subscription successful! You can now message this creator.");
  };

  return (
    <div className={`${styles.container} ${className}`}>
      <header className={styles.header}>
        <Button variant="ghost" size="icon" className={styles.backButton} onClick={onBack}>
          <ArrowLeft size={20} />
        </Button>
        <Avatar className={styles.avatar}>
          <AvatarImage src={otherUser.avatarUrl} alt={otherUser.displayName} />
          <AvatarFallback>{otherUser.displayName?.charAt(0) || otherUser.username?.charAt(0) || '?'}</AvatarFallback>
        </Avatar>
        <div className={styles.headerInfo}>
          <div className={styles.userInfo}>
            <h3 className={styles.displayName}>{otherUser.displayName}</h3>
            {isCreator && (
              <Crown size={16} className={styles.creatorIcon} />
            )}
          </div>
          <div className={styles.statusInfo}>
            <p className={styles.username}>@{otherUser.username}</p>
            {isCreator && isSubscribed && (
              <div className={styles.subscriptionStatus}>
                <Check size={14} />
                <span>Subscribed</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className={styles.messageList}>
        {conversation.messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.messageRow} ${
              msg.senderId === currentUser.id.toString() ? styles.sent : styles.received
            }`}
          >
            <div className={styles.messageBubble}>
              <p>{msg.content}</p>
              <span className={styles.messageTimestamp}>{msg.timestamp}</span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {canMessage ? (
        <form className={styles.inputArea} onSubmit={handleSendMessage}>
          <Input
            type="text"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className={styles.messageInput}
            disabled={sendMessageMutation.isPending}
          />
          <Button type="submit" size="icon" disabled={!newMessage.trim() || sendMessageMutation.isPending}>
            <Send size={20} />
          </Button>
        </form>
      ) : (
        <div className={styles.paywall}>
          <Lock size={20} />
          {!hasBasicMessaging ? (
            <>
              <p>Upgrade to PRO to send messages.</p>
              <Button size="sm">Upgrade to PRO</Button>
            </>
          ) : (
            <>
              <div className={styles.paywallContent}>
                <Crown size={24} className={styles.creatorIcon} />
                <h3>Subscribe to Message</h3>
                <p>Subscribe to @{otherUser.username} to start messaging this creator.</p>
                {otherUser.monthlySubscriptionPrice && (
                  <p className={styles.subscriptionPrice}>
                    ${otherUser.monthlySubscriptionPrice.toFixed(2)}/month
                  </p>
                )}
              </div>
              <Button size="sm" onClick={() => setShowSubscriptionModal(true)}>
                Subscribe Now
              </Button>
            </>
          )}
        </div>
      )}

      {isCreator && otherUser.monthlySubscriptionPrice && (
        <SubscriptionModal
          creator={{
            id: parseInt(otherUser.id),
            username: otherUser.username,
            avatarUrl: otherUser.avatarUrl || '',
            monthlyPrice: otherUser.monthlySubscriptionPrice,
          }}
          open={showSubscriptionModal}
          onOpenChange={setShowSubscriptionModal}
          onSubscriptionSuccess={handleSubscriptionSuccess}
        />
      )}
    </div>
  );
};