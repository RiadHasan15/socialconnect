"use client";

import { useState } from "react";
import { MessageList } from "../components/MessageList";
import { ChatWindow } from "../components/ChatWindow";
import { useMessageList } from "../helpers/useMessages";
import { Skeleton } from "../components/Skeleton";
import { MessageSquare, MessagesSquare } from "lucide-react";
import styles from "./messages.module.css";

const MessagesSkeleton = () => (
  <div className={styles.container}>
    <div className={styles.listPanel}>
      <div className={styles.listHeader}>
        <Skeleton style={{ width: '120px', height: '1.5rem' }} />
      </div>
      <div className={styles.skeletonList}>
        {[...Array(5)].map((_, i) => (
          <div key={i} className={styles.skeletonItem}>
            <Skeleton style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
            <div className={styles.skeletonItemText}>
              <Skeleton style={{ width: '80%', height: '1rem' }} />
              <Skeleton style={{ width: '60%', height: '0.8rem', marginTop: '0.5rem' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
    <div className={styles.chatPanel}>
      <div className={styles.chatPlaceholder}>
        <MessagesSquare size={64} className={styles.placeholderIcon} />
        <h2 className={styles.placeholderTitle}>Select a conversation</h2>
        <p className={styles.placeholderText}>
          Choose a conversation from the list to start chatting.
        </p>
      </div>
    </div>
  </div>
);

export default function MessagesPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  const { data: conversations, isFetching, error } = useMessageList();

  if (isFetching) {
    return <MessagesSkeleton />;
  }

  if (error) {
    return (
      <div className={styles.errorState}>
        <MessageSquare size={48} />
        <h2>Could not load messages</h2>
        <p>There was an error fetching your conversations. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={`${styles.listPanel} ${selectedConversationId ? styles.listPanelHiddenOnMobile : ''}`}>
        <MessageList
          conversations={conversations || []}
          selectedConversationId={selectedConversationId}
          onSelectConversation={setSelectedConversationId}
        />
      </div>
      <div className={`${styles.chatPanel} ${!selectedConversationId ? styles.chatPanelHiddenOnMobile : ''}`}>
        {selectedConversationId ? (
          <ChatWindow
            conversationId={selectedConversationId}
            onBack={() => setSelectedConversationId(null)}
          />
        ) : (
          <div className={styles.chatPlaceholder}>
            <MessagesSquare size={64} className={styles.placeholderIcon} />
            <h2 className={styles.placeholderTitle}>Select a conversation</h2>
            <p className={styles.placeholderText}>
              Choose a conversation from the list to start chatting.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}