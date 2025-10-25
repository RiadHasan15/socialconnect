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
    const { commentId, action } = req.body;
    
    if (!commentId || !action) {
      return res.status(400).json({ error: 'Missing commentId or action' });
    }

    if (action !== 'like' && action !== 'unlike') {
      return res.status(400).json({ error: 'Invalid action. Must be "like" or "unlike"' });
    }

    try {
      if (action === 'like') {
        // Add like
        const { error: insertError } = await supabase
          .from('comment_likes')
          .insert({
            comment_id: commentId,
            user_id: user.id
          });

        if (insertError) {
          // If already liked, just return current state
          if (insertError.code === '23505') { // Unique constraint violation
            const { data: likeCount } = await supabase
              .from('comment_likes')
              .select('*', { count: 'exact' })
              .eq('comment_id', commentId);
            
            return res.status(200).json({ 
              isLiked: true, 
              likeCount: likeCount?.length || 0 
            });
          }
          throw insertError;
        }

        // Create notification for comment author (if not liking own comment)
        try {
          // Get comment details to find the author
          const { data: commentData } = await supabase
            .from('post_comments')
            .select(`
              user_id,
              posts!inner (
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
            const { NotificationService } = await import('../../helpers/notificationService');
            
            const likerName = (likerProfile as any)?.display_name || (likerProfile as any)?.username || 'Someone';
            
            await NotificationService.createNotification(
              (commentData as any).user_id,
              'like',
              'Comment Liked',
              `${likerName} liked your comment`,
              { 
                commentId, 
                postId: (commentData as any).posts?.id,
                likerId: user.id 
              }
            );
          }
        } catch (notificationError) {
          console.error('Error creating comment like notification:', notificationError);
          // Don't fail the like operation if notification fails
        }
      } else {
        // Remove like
        const { error: deleteError } = await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', user.id);

        if (deleteError) throw deleteError;
      }

      // Get updated like count and user's like status
      const [{ data: likeCount }, { data: userLike }] = await Promise.all([
        supabase
          .from('comment_likes')
          .select('*', { count: 'exact' })
          .eq('comment_id', commentId),
        supabase
          .from('comment_likes')
          .select('*')
          .eq('comment_id', commentId)
          .eq('user_id', user.id)
          .single()
      ]);

      res.status(200).json({
        isLiked: !!userLike,
        likeCount: likeCount?.length || 0
      });
    } catch (error) {
      console.error('Error toggling comment like:', error);
      res.status(500).json({ error: 'Failed to toggle comment like' });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
