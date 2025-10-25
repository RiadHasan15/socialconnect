import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });

  // Get the current user
  const { data: { user }, error: userError } = await supabase.auth.getUser(token);
  if (userError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  if (req.method === 'POST') {
    // Toggle like on a TipSnap comment
    const { commentId, action } = req.body;
    
    if (!commentId || !action) {
      return res.status(400).json({ error: 'Missing commentId or action' });
    }

    if (!['like', 'unlike'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action. Use "like" or "unlike"' });
    }

    try {
      // First verify the comment exists
      const { data: comment, error: commentError } = await supabase
        .from('tipsnaps_comments')
        .select('id, user_id')
        .eq('id', commentId)
        .single();

      if (commentError || !comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      // Don't allow users to like their own comments
      if (comment.user_id === user.id) {
        return res.status(400).json({ error: 'Cannot like your own comment' });
      }

      if (action === 'like') {
        // Check if already liked
        const { data: existingLike } = await supabase
          .from('tipsnaps_comment_likes')
          .select('id')
          .eq('comment_id', commentId)
          .eq('user_id', user.id)
          .single();

        if (existingLike) {
          return res.status(400).json({ error: 'Already liked this comment' });
        }

        // Add like
        const { error: likeError } = await supabase
          .from('tipsnaps_comment_likes')
          .insert({
            comment_id: commentId,
            user_id: user.id
          });

        if (likeError) {
          console.error('Error liking TipSnap comment:', likeError);
          return res.status(500).json({ error: 'Failed to like comment' });
        }

        // Update likes count
        await supabase.rpc('increment_tipsnap_comment_likes', { comment_id: commentId });

        // Create notification for comment author (if not liking own comment)
        try {
          // Get comment details to find the author
          const { data: commentData } = await supabase
            .from('tipsnaps_comments')
            .select(`
              user_id,
              tipsnaps!inner (
                user_id,
                id
              )
            `)
            .eq('id', commentId)
            .single();

          if (commentData && (commentData as any).user_id !== user.id) {
            // Get liker's profile information
            const { data: likerProfile } = await supabase
              .from('profiles')
              .select('username, display_name, avatar_url')
              .eq('id', user.id)
              .single();

            // Import NotificationService dynamically to avoid circular imports
            const { NotificationService } = await import('../../../helpers/notificationService');
            
            const likerName = (likerProfile as any)?.display_name || (likerProfile as any)?.username || 'Someone';
            
            await NotificationService.createNotification(
              (commentData as any).user_id,
              'like',
              'Comment Liked',
              `${likerName} liked your comment on a TipSnap`,
              { 
                commentId, 
                tipsnapId: (commentData as any).tipsnaps?.id,
                likerId: user.id 
              }
            );
          }
        } catch (notificationError) {
          console.error('Error creating TipSnap comment like notification:', notificationError);
          // Don't fail the like operation if notification fails
        }

        return res.status(200).json({ success: true, action: 'liked' });
      } else {
        // Unlike
        const { error: unlikeError } = await supabase
          .from('tipsnaps_comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', user.id);

        if (unlikeError) {
          console.error('Error unliking TipSnap comment:', unlikeError);
          return res.status(500).json({ error: 'Failed to unlike comment' });
        }

        // Update likes count
        await supabase.rpc('decrement_tipsnap_comment_likes', { comment_id: commentId });

        return res.status(200).json({ success: true, action: 'unliked' });
      }
    } catch (error) {
      console.error('Error in POST /api/tipsnaps/comment-likes:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method === 'GET') {
    // Get like status for a comment
    const { commentId } = req.query;
    
    if (!commentId) {
      return res.status(400).json({ error: 'Missing commentId' });
    }

    try {
      const { data: like, error: likeError } = await supabase
        .from('tipsnaps_comment_likes')
        .select('id')
        .eq('comment_id', commentId)
        .eq('user_id', user.id)
        .single();

      if (likeError && likeError.code !== 'PGRST116') {
        console.error('Error checking TipSnap comment like status:', likeError);
        return res.status(500).json({ error: 'Failed to check like status' });
      }

      return res.status(200).json({ 
        success: true, 
        isLiked: !!like 
      });
    } catch (error) {
      console.error('Error in GET /api/tipsnaps/comment-likes:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
