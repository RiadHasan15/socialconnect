import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Heart, MessageCircle, MoreHorizontal, Send, Trash2, Edit2, Reply, Flag } from 'lucide-react';
import { useAuth } from '../helpers/useAuth';
import { TipSnapService, type TipSnapComment } from '../helpers/tipsnapService';
import { RealtimeService } from '../helpers/realtimeService';
import { toast } from 'sonner';
import styles from './TipSnapsComments.module.css';

interface TipSnapsCommentsProps {
  isOpen: boolean;
  onClose: () => void;
  tipSnapId: string;
  commentsCount: number;
  onCommentsCountChange: (count: number) => void;
  onReportComment?: (commentId: string) => void;
}

interface CommentWithReplies extends TipSnapComment {
  replies?: TipSnapComment[];
  showReplies?: boolean;
  is_liked?: boolean;
}

export default function TipSnapsComments({
  isOpen,
  onClose,
  tipSnapId,
  commentsCount,
  onCommentsCountChange,
  onReportComment
}: TipSnapsCommentsProps) {
  const auth = useAuth();
  const user = auth?.user;
  const [comments, setComments] = useState<CommentWithReplies[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Load comments when modal opens
  useEffect(() => {
    if (isOpen && tipSnapId) {
      loadComments();
    }
  }, [isOpen, tipSnapId]);

  // Set up real-time comment updates
  useEffect(() => {
    if (!isOpen || !tipSnapId) return;

    const subscription = RealtimeService.subscribeToTipSnapComments(tipSnapId, (comment) => {
      if (comment._deleted) {
        // Remove deleted comment
        setComments(prev => prev.filter(c => c.id !== comment.id));
        onCommentsCountChange(Math.max(commentsCount - 1, 0));
      } else {
        // Add new comment with user data
        TipSnapService.getComments(tipSnapId, 1, 1, undefined, user?.id).then(result => {
          if (result.success && result.comments.length > 0) {
            const newComment = result.comments[0];
            if (newComment.id === comment.id) {
              setComments(prev => [newComment, ...prev]);
              onCommentsCountChange(commentsCount + 1);
            }
          }
        });
      }
    });

    return () => {
      if (subscription) {
        RealtimeService.unsubscribe(`tipsnap-comments:${tipSnapId}`);
      }
    };
  }, [isOpen, tipSnapId, commentsCount, onCommentsCountChange, user?.id]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [newComment]);

  useEffect(() => {
    if (replyTextareaRef.current) {
      replyTextareaRef.current.style.height = 'auto';
      replyTextareaRef.current.style.height = `${replyTextareaRef.current.scrollHeight}px`;
    }
  }, [replyContent]);

  const loadComments = async (pageNum = 1) => {
    try {
      setIsLoading(true);
      const result = await TipSnapService.getComments(tipSnapId, pageNum, 10, undefined, user?.id);
      
      if (result.success) {
        if (pageNum === 1) {
          setComments(result.comments);
        } else {
          setComments(prev => [...prev, ...result.comments]);
        }
        setHasMore(result.hasMore);
        setPage(pageNum);
      } else {
        toast.error('Failed to load comments');
      }
    } catch (error) {
      console.error('Error loading comments:', error);
      toast.error('Error loading comments');
    } finally {
      setIsLoading(false);
    }
  };

  const loadReplies = async (commentId: string) => {
    try {
      const result = await TipSnapService.getComments(tipSnapId, 1, 10, commentId, user?.id);
      
      if (result.success) {
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, replies: result.comments, showReplies: true }
            : comment
        ));
      }
    } catch (error) {
      console.error('Error loading replies:', error);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim() || !user) return;

    try {
      setIsPosting(true);
      const result = await TipSnapService.createComment(tipSnapId, user.id, newComment.trim());
      
      if (result.success && result.comment) {
        setComments(prev => [result.comment!, ...prev]);
        setNewComment('');
        onCommentsCountChange(commentsCount + 1);
        toast.success('Comment posted');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error posting comment:', error);
      toast.error('Failed to post comment');
    } finally {
      setIsPosting(false);
    }
  };

  const handlePostReply = async (parentCommentId: string) => {
    if (!replyContent.trim() || !user) return;

    try {
      setIsPosting(true);
      const result = await TipSnapService.createComment(tipSnapId, user.id, replyContent.trim(), parentCommentId);
      
      if (result.success && result.comment) {
        // Update the parent comment with the new reply
        setComments(prev => prev.map(comment => 
          comment.id === parentCommentId 
            ? { 
                ...comment, 
                replies: [...(comment.replies || []), result.comment!],
                showReplies: true 
              }
            : comment
        ));
        setReplyContent('');
        setReplyingTo(null);
        onCommentsCountChange(commentsCount + 1);
        toast.success('Reply posted');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error posting reply:', error);
      toast.error('Failed to post reply');
    } finally {
      setIsPosting(false);
    }
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!user) return;

    try {
      const result = await TipSnapService.toggleCommentLike(commentId, user.id);
      
      if (result.success) {
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, likes_count: result.likesCount, is_liked: result.isLiked }
            : comment
        ));
      }
    } catch (error) {
      console.error('Error toggling comment like:', error);
      toast.error('Failed to update like');
    }
  };

  const handleEditComment = async (commentId: string) => {
    if (!editingContent.trim() || !user) return;

    try {
      const result = await TipSnapService.updateComment(commentId, user.id, editingContent.trim());
      
      if (result.success && result.comment) {
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? result.comment!
            : comment
        ));
        setEditingComment(null);
        setEditingContent('');
        toast.success('Comment updated');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error updating comment:', error);
      toast.error('Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;

    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const result = await TipSnapService.deleteComment(commentId, user.id);
      
      if (result.success) {
        setComments(prev => prev.filter(comment => comment.id !== commentId));
        onCommentsCountChange(Math.max(commentsCount - 1, 0));
        toast.success('Comment deleted');
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error('Failed to delete comment');
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const CommentItem = ({ comment, isReply = false }: { comment: CommentWithReplies; isReply?: boolean }) => (
    <div className={`${styles.commentItem} ${isReply ? styles.replyItem : ''}`}>
      <Avatar className={styles.commentAvatar}>
        <AvatarImage src={comment.user?.avatar_url} />
        <AvatarFallback>
          {comment.user?.display_name?.charAt(0) || comment.user?.username?.charAt(0) || '?'}
        </AvatarFallback>
      </Avatar>
      
      <div className={styles.commentContent}>
        <div className={styles.commentHeader}>
          <span className={styles.commentAuthor}>
            {comment.user?.display_name || comment.user?.username}
          </span>
          <span className={styles.commentTime}>
            {formatTimeAgo(comment.created_at)}
          </span>
        </div>
        
        {editingComment === comment.id ? (
          <div className={styles.editForm}>
            <Textarea
              value={editingContent}
              onChange={(e) => setEditingContent(e.target.value)}
              className={styles.editTextarea}
              placeholder="Edit your comment..."
              maxLength={1000}
            />
            <div className={styles.editActions}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingComment(null);
                  setEditingContent('');
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => handleEditComment(comment.id)}
                disabled={!editingContent.trim()}
              >
                Save
              </Button>
            </div>
          </div>
        ) : (
          <div className={styles.commentText}>
            {comment.content}
          </div>
        )}
        
        <div className={styles.commentActions}>
          <button
            className={`${styles.actionButton} ${comment.is_liked ? styles.liked : ''}`}
            onClick={() => handleToggleCommentLike(comment.id)}
          >
            <Heart size={16} />
            {comment.likes_count > 0 && <span>{comment.likes_count}</span>}
          </button>
          
          {!isReply && (
            <button
              className={styles.actionButton}
              onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
            >
              <Reply size={16} />
              Reply
            </button>
          )}
          
          {user && user.id !== comment.user_id && onReportComment && (
            <button
              className={styles.actionButton}
              onClick={() => onReportComment(comment.id)}
              title="Report comment"
            >
              <Flag size={16} />
            </button>
          )}
          
          {user?.id === comment.user_id && (
            <div className={styles.commentMenu}>
              <button
                className={styles.actionButton}
                onClick={() => {
                  setEditingComment(comment.id);
                  setEditingContent(comment.content);
                }}
              >
                <Edit2 size={16} />
              </button>
              <button
                className={styles.actionButton}
                onClick={() => handleDeleteComment(comment.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
        
        {/* Reply form */}
        {replyingTo === comment.id && (
          <div className={styles.replyForm}>
            <Textarea
              ref={replyTextareaRef}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder={`Reply to ${comment.user?.display_name || comment.user?.username}...`}
              className={styles.replyTextarea}
              maxLength={1000}
            />
            <div className={styles.replyActions}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setReplyingTo(null);
                  setReplyContent('');
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => handlePostReply(comment.id)}
                disabled={!replyContent.trim() || isPosting}
              >
                {isPosting ? 'Posting...' : 'Reply'}
              </Button>
            </div>
          </div>
        )}
        
        {/* Show replies button */}
        {!isReply && comment.replies && comment.replies.length > 0 && !comment.showReplies && (
          <button
            className={styles.showRepliesButton}
            onClick={() => loadReplies(comment.id)}
          >
            <MessageCircle size={14} />
            View {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
          </button>
        )}
        
        {/* Replies */}
        {comment.showReplies && comment.replies && (
          <div className={styles.repliesContainer}>
            {comment.replies.map((reply) => (
              <CommentItem key={reply.id} comment={reply} isReply />
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.commentsModal}>
        <DialogHeader>
          <DialogTitle>
            Comments ({commentsCount})
          </DialogTitle>
        </DialogHeader>
        
        <div className={styles.commentsContent}>
          {/* New comment form */}
          <div className={styles.newCommentForm}>
            <Avatar className={styles.userAvatar}>
              <AvatarImage src={user?.user_metadata?.avatar_url} />
              <AvatarFallback>
                {user?.user_metadata?.display_name?.charAt(0) || user?.email?.charAt(0) || '?'}
              </AvatarFallback>
            </Avatar>
            <div className={styles.commentInput}>
              <Textarea
                ref={textareaRef}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className={styles.newCommentTextarea}
                maxLength={1000}
              />
              <Button
                size="sm"
                onClick={handlePostComment}
                disabled={!newComment.trim() || isPosting}
                className={styles.postButton}
              >
                <Send size={16} />
              </Button>
            </div>
          </div>
          
          {/* Comments list */}
          <div className={styles.commentsList}>
            {isLoading && comments.length === 0 ? (
              <div className={styles.loadingState}>
                <div className={styles.loadingSpinner} />
                Loading comments...
              </div>
            ) : comments.length === 0 ? (
              <div className={styles.emptyState}>
                <MessageCircle size={48} />
                <p>No comments yet</p>
                <span>Be the first to comment!</span>
              </div>
            ) : (
              <>
                {comments.map((comment) => (
                  <CommentItem key={comment.id} comment={comment} />
                ))}
                
                {hasMore && (
                  <Button
                    variant="outline"
                    onClick={() => loadComments(page + 1)}
                    disabled={isLoading}
                    className={styles.loadMoreButton}
                  >
                    {isLoading ? 'Loading...' : 'Load more comments'}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
