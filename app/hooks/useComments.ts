import { useState, useEffect } from 'react';
import { supabase } from '../../supabase/client';
import { useAuth } from '../../helpers/useAuth';
import { toast } from 'sonner';

export interface Comment {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  parent_comment_id?: string | null;
  temp?: boolean;
  user_profile?: {
    username: string;
    display_name: string;
    avatar_url: string;
  };
  replies?: Comment[];
  reply_count?: number;
  like_count?: number;
  is_liked?: boolean;
}

export function useComments(postId: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());
  const authResult = useAuth() as any;

  // Fetch comments
  const fetchComments = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/comments?postId=${postId}`, {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const data = await res.json();
      if (res.ok) {
        setComments(data.comments);
      } else {
        setError(data.error);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  // Helper function to recursively find and update a comment
  const updateCommentInTree = (comments: Comment[], parentId: string, updater: (comment: Comment) => Comment): Comment[] => {
    return comments.map(comment => {
      if (comment.id === parentId) {
        return updater(comment);
      }
      if (comment.replies && comment.replies.length > 0) {
        return {
          ...comment,
          replies: updateCommentInTree(comment.replies, parentId, updater)
        };
      }
      return comment;
    });
  };

  // Add comment
  async function addComment(content: string, parentCommentId?: string) {
    if (!authResult?.user) {
      toast.error('Please sign in to comment');
      return;
    }
    // Optimistic UI
    const tempComment: Comment = {
      id: Math.random().toString(36),
      user_id: authResult.user.id,
      content,
      created_at: new Date().toISOString(),
      parent_comment_id: parentCommentId || null,
      temp: true,
      user_profile: {
        username: authResult.userProfile?.username || 'User',
        display_name: authResult.userProfile?.display_name || 'User',
        avatar_url: authResult.userProfile?.avatar_url || '',
      },
    };

    if (parentCommentId) {
      // Adding a reply - insert into the parent's replies array using recursive update
      setComments(prev => updateCommentInTree(prev, parentCommentId, (parentComment) => ({
        ...parentComment,
        replies: [...(parentComment.replies || []), tempComment],
        reply_count: (parentComment.reply_count || 0) + 1
      })));
    } else {
      // Adding a top-level comment
      setComments(prev => [...prev, tempComment]);
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No session token');
      }
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ postId, content, parentCommentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // Refetch comments to get real data
      setTimeout(() => {
        fetchComments();
      }, 500);
    } catch (err: any) {
      // Remove temp comment on error
      if (parentCommentId) {
        setComments(prev => updateCommentInTree(prev, parentCommentId, (parentComment) => ({
          ...parentComment,
          replies: (parentComment.replies || []).filter(c => c.id !== tempComment.id),
          reply_count: Math.max((parentComment.reply_count || 1) - 1, 0)
        })));
      } else {
        setComments(prev => prev.filter(c => c.id !== tempComment.id));
      }
      toast.error(err.message || 'Failed to add comment');
    }
  }

  // Helper function to recursively remove a comment from the tree
  const removeCommentFromTree = (comments: Comment[], commentId: string): Comment[] => {
    return comments.filter(comment => comment.id !== commentId).map(comment => ({
      ...comment,
      replies: comment.replies ? removeCommentFromTree(comment.replies, commentId) : undefined,
      reply_count: comment.replies?.some(reply => reply.id === commentId) 
        ? Math.max((comment.reply_count || 1) - 1, 0)
        : comment.reply_count
    }));
  };

  // Delete comment
  async function deleteComment(commentId: string) {
    if (!authResult?.user) {
      toast.error('Please sign in to delete comments');
      return;
    }

    // Optimistic update - remove comment immediately
    const originalComments = comments;
    setComments(prev => removeCommentFromTree(prev, commentId));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('No session token');
      }
      const res = await fetch('/api/comments', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ commentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Comment deleted');
    } catch (err: any) {
      // Restore comments on error
      setComments(originalComments);
      toast.error(err.message || 'Failed to delete comment');
    }
  }

  // Toggle replies visibility
  const toggleReplies = (commentId: string) => {
    setExpandedReplies(prev => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });
  };

  // Load replies for a specific comment
  const loadReplies = async (commentId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/comments?postId=${postId}&parentCommentId=${commentId}`, {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const data = await res.json();
      if (res.ok) {
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, replies: data.comments }
            : comment
        ));
      }
    } catch (error) {
      console.error('Error loading replies:', error);
    }
  };

  return { 
    comments, 
    loading, 
    error, 
    addComment, 
    deleteComment, 
    expandedReplies, 
    toggleReplies, 
    loadReplies 
  };
}
