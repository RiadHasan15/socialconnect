import { useState } from "react";
import { Comment } from "../app/hooks/useComments";
import { useCommentLike } from "../app/hooks/useCommentLike";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { X, Heart, MessageCircle, Flag } from "lucide-react";
import styles from "./CommentItem.module.css";

interface CommentItemProps {
  comment: Comment;
  onDelete?: (commentId: string) => void;
  onReply?: (content: string, parentCommentId: string) => void;
  onToggleReplies?: (commentId: string) => void;
  onLoadReplies?: (commentId: string) => void;
  currentUserId?: string;
  isExpanded?: boolean;
  level?: number;
  onReport?: () => void;
}

export const CommentItem = ({ 
  comment, 
  onDelete, 
  onReply, 
  onToggleReplies,
  onLoadReplies,
  currentUserId, 
  isExpanded = false,
  level = 0,
  onReport
}: CommentItemProps) => {
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Like functionality
  const { liked, likeCount, isPending, handleToggle } = useCommentLike({
    commentId: comment.id,
    initialLiked: comment.is_liked || false,
    initialLikeCount: comment.like_count || 0,
  });

  const canDelete = currentUserId === comment.user_id;
  const isReply = level > 0;
  const hasReplies = (comment.reply_count || 0) > 0;

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !onReply) return;
    
    setIsSubmitting(true);
    await onReply(replyText.trim(), comment.id);
    setReplyText("");
    setIsReplying(false);
    setIsSubmitting(false);
  };

  const handleToggleReplies = () => {
    if (onToggleReplies) {
      onToggleReplies(comment.id);
      // Load replies if expanding for the first time
      if (!isExpanded && (!comment.replies || comment.replies.length === 0) && onLoadReplies) {
        onLoadReplies(comment.id);
      }
    }
  };

  return (
    <div className={`${styles.commentWrapper} ${isReply ? styles.replyWrapper : ""}`}>
      <div className={styles.commentItem}>
        {/* Avatar */}
        <Avatar className={styles.commentAvatar}>
          {comment.user_profile?.avatar_url ? (
            <AvatarImage src={comment.user_profile.avatar_url} alt={comment.user_profile.display_name} />
          ) : null}
          <AvatarFallback>
            {comment.user_profile?.display_name?.charAt(0).toUpperCase() || 
             comment.user_profile?.username?.charAt(0).toUpperCase() || '?'}
          </AvatarFallback>
        </Avatar>

        {/* Comment Content */}
        <div className={styles.commentContent}>
          <div className={styles.commentBubble}>
            <span className={styles.commentUser}>
              {comment.user_profile?.display_name || comment.user_profile?.username || 'User'}
            </span>
            <span className={styles.commentText}>{comment.content}</span>
          </div>
          
          {/* Comment Actions */}
          <div className={styles.commentActions}>
            <span className={styles.commentTime}>
              {new Date(comment.created_at).toLocaleDateString()}
            </span>
            
            <Button
              variant="ghost"
              size="sm"
              className={`${styles.actionButton} ${liked ? styles.liked : ''}`}
              onClick={handleToggle}
              disabled={isPending}
            >
              <Heart size={12} fill={liked ? "currentColor" : "none"} />
              {likeCount > 0 && (
                <span className={styles.likeCount}>{likeCount}</span>
              )}
            </Button>
            
        {/* Report comment (delegates to parent post modal when provided) */}
        {currentUserId && currentUserId !== comment.user_id && onReport && (
          <Button
            variant="ghost"
            size="sm"
            className={styles.actionButton}
            onClick={onReport}
            title="Report comment"
          >
            <Flag size={12} />
          </Button>
        )}

            {!isReply && (
              <Button
                variant="ghost"
                size="sm"
                className={styles.actionButton}
                onClick={() => setIsReplying(!isReplying)}
              >
                Reply
              </Button>
            )}

            {!isReply && comment.reply_count && comment.reply_count > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className={styles.actionButton}
                onClick={handleToggleReplies}
              >
                <MessageCircle size={12} />
                {isExpanded ? 'Hide' : 'View'} {comment.reply_count} {comment.reply_count === 1 ? 'reply' : 'replies'}
              </Button>
            )}
          </div>
        </div>

        {/* Delete Button */}
        {canDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            className={styles.deleteButton}
            onClick={() => onDelete && onDelete(comment.id)}
            title="Delete comment"
          >
            <X size={14} />
          </Button>
        )}
      </div>

      {/* Reply Input */}
      {isReplying && (
        <div className={styles.replyForm}>
          <Avatar className={styles.replyAvatar}>
            <AvatarFallback>You</AvatarFallback>
          </Avatar>
          <form className={styles.replyInputForm} onSubmit={handleReplySubmit}>
            <input
              type="text"
              className={styles.replyInput}
              placeholder={`Reply to ${comment.user_profile?.display_name || 'user'}...`}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              disabled={isSubmitting}
              maxLength={300}
              autoFocus
            />
            <div className={styles.replyActions}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsReplying(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !replyText.trim()}
              >
                {isSubmitting ? 'Replying...' : 'Reply'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Nested Replies */}
      {isExpanded && comment.replies && comment.replies.length > 0 && (
        <div className={styles.repliesContainer}>
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              onDelete={onDelete}
              currentUserId={currentUserId}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};
