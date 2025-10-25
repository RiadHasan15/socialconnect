
import type { NextApiRequest, NextApiResponse } from 'next';

import { createApiRouteClient } from '../../utils/supabase/server';


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Use SSR-compliant Supabase client (reads session from cookies)
  const supabase = await createApiRouteClient(req, res);
  // Get user from session (cookie-based)
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  const currentUserId = user.id;

  if (req.method === 'GET') {
    // Fetch comments for a post 
    const { postId, parentCommentId } = req.query;
    // Ensure postId and parentCommentId are strings
    const postIdStr = Array.isArray(postId) ? postId[0] : postId;
    const parentCommentIdStr = Array.isArray(parentCommentId) ? parentCommentId[0] : parentCommentId;
    if (!postIdStr) return res.status(400).json({ error: 'Missing postId' });

    try {
      let query = supabase
        .from('post_comments')
        .select('id, user_id, content, created_at, parent_comment_id')
        .eq('post_id', postIdStr)
        .order('created_at', { ascending: true });

      // If parentCommentId is provided, fetch replies to that comment
      if (parentCommentIdStr) {
        query = query.eq('parent_comment_id', parentCommentIdStr);
      } else {
        // Otherwise, fetch only top-level comments (no parent)
        query = query.is('parent_comment_id', null);
      }

      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching comments:', error);
        return res.status(500).json({ error: error.message });
      }
      
      // For each comment, fetch the user profile, reply count, and like information
      // currentUserId is already set above

      const commentsWithProfiles = await Promise.all(
        (data || []).map(async (comment: any) => {
          try {
            const [profileResult, replyResult, likeResult, userLikeResult] = await Promise.all([
              // Get user profile
              supabase
                .from('profiles')
                .select('username, display_name, avatar_url')
                .eq('id', comment.user_id)
                .single(),
              // Get reply count for top-level comments
              !comment.parent_comment_id ? supabase
                .from('post_comments')
                .select('*', { count: 'exact', head: true })
                .eq('parent_comment_id', comment.id) : Promise.resolve({ count: 0 }),
              // Get like count
              supabase
                .from('comment_likes')
                .select('*', { count: 'exact', head: true })
                .eq('comment_id', comment.id),
              // Check if current user liked this comment
              currentUserId ? supabase
                .from('comment_likes')
                .select('*')
                .eq('comment_id', comment.id)
                .eq('user_id', currentUserId)
                .single() : Promise.resolve({ data: null })
            ]);
            
            return {
              ...comment,
              user_profile: profileResult.data || null,
              reply_count: replyResult.count || 0,
              like_count: likeResult.count || 0,
              is_liked: !!userLikeResult.data,
            };
          } catch (err) {
            return {
              ...comment,
              user_profile: null,
              reply_count: 0,
              like_count: 0,
              is_liked: false,
            };
          }
        })
      );
      
      return res.status(200).json({ comments: commentsWithProfiles });
    } catch (err) {
      console.error('Unexpected error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method === 'POST') {
    // Add a new comment or reply
    const { postId, content, parentCommentId } = req.body;
    if (!postId || !content) return res.status(400).json({ error: 'Missing postId or content' });
    
    try {
      const insertData: any = { 
        post_id: postId, 
        content: content.trim() 
      };
      
      if (parentCommentId) {
        insertData.parent_comment_id = parentCommentId;
      }

      const { data, error } = await supabase
        .from('post_comments')
        .insert(insertData)
        .select('id, user_id, content, created_at, parent_comment_id')
        .single();
        
      if (error) {
        console.error('Error creating comment:', error);
        return res.status(500).json({ error: error.message });
      }
      
      // Fetch the user profile for the new comment
      const { data: profile } = await supabase
        .from('profiles')
        .select('username, display_name, avatar_url')
        .eq('id', data.user_id)
        .single();
      
      const transformedComment = {
        ...data,
        user_profile: profile || null,
        reply_count: 0,
      };

      // Create notification for the post owner (if not commenting on own post)
      // Use Promise.all to run notification creation in parallel with response
      const notificationPromise = (async () => {
        try {
          // Get the post owner
          const { data: postData } = await supabase
            .from('posts')
            .select('user_id')
            .eq('id', postId)
            .single();

          if (postData && postData.user_id !== data.user_id) {
            // Import NotificationService dynamically to avoid circular imports
            const { NotificationService } = await import('../../helpers/notificationService');
            
            // Create notification without waiting for it to complete
            NotificationService.createNotification(
              postData.user_id,
              'comment',
              'New Comment',
              `${profile?.display_name || profile?.username || 'Someone'} commented on your post`,
              { postId, commentId: data.id }
            ).catch(notificationError => {
              console.error('Error creating comment notification:', notificationError);
            });
          }
        } catch (notificationError) {
          console.error('Error creating comment notification:', notificationError);
        }
      })();

      // Don't wait for notification to complete - fire and forget
      // This prevents notification delays from affecting comment creation
      
      return res.status(200).json({ comment: transformedComment });
    } catch (err) {
      console.error('Unexpected error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method === 'DELETE') {
    // Delete a comment
    const { commentId } = req.body;
    if (!commentId) return res.status(400).json({ error: 'Missing commentId' });
    
    // First check if the comment belongs to the current user
    const { data: commentData, error: fetchError } = await supabase
      .from('post_comments')
      .select('user_id')
      .eq('id', commentId)
      .single();
    
    if (fetchError || !commentData) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }
    
    // Check if user owns the comment
    if (commentData.user_id !== user.id) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }
    
    // Delete the comment
    const { error: deleteError } = await supabase
      .from('post_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);
    
    if (deleteError) return res.status(500).json({ error: deleteError.message });
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
