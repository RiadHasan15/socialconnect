"use client";

import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { ConversationSummary } from "../helpers/types";

import styles from "./MessageList.module.css";

interface MessageListProps {
  conversations: ConversationSummary[];
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
  className?: string;
  onReportSelectedConversation?: (conversationId: string) => void;
}

export const MessageList = ({
  conversations,
  selectedConversationId,
  onSelectConversation,
  className,
  onReportSelectedConversation,
}: MessageListProps) => {
  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>Messages</h2>
        {onReportSelectedConversation && selectedConversationId && (
          <button
            className={styles.reportButton}
            onClick={(e) => {
              e.stopPropagation();
              onReportSelectedConversation(selectedConversationId);
            }}
            title="Report conversation"
          >
            Report
          </button>
        )}
      </div>
      <div className={styles.list}>
        {conversations.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No conversations yet.</p>
          </div>
        ) : (
          conversations.map((convo) => {
            const otherUser = convo.participants[0]; // Assuming first participant is the other user
            return (
              <button
                key={convo.id}
                className={`${styles.conversationItem} ${
                  selectedConversationId === convo.id ? styles.selected : ""
                }`}
                onClick={() => onSelectConversation(convo.id)}
              >
                <Avatar className={styles.avatar}>
                  <AvatarImage src={otherUser.avatarUrl} alt={otherUser.displayName} />
                  <AvatarFallback>{otherUser.displayName?.charAt(0) || otherUser.username?.charAt(0) || '?'}</AvatarFallback>
                </Avatar>
                <div className={styles.conversationDetails}>
                  <div className={styles.detailsHeader}>
                    <span className={styles.displayName}>{otherUser.displayName}</span>
                    <span className={styles.timestamp}>{convo.lastMessage?.timestamp}</span>
                  </div>
                  <p className={styles.lastMessage}>{convo.lastMessage?.content}</p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
