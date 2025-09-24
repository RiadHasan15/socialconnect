import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface TipSnapComment {
  id: string;
  tipsnap_id: string;
  user_id: string;
  content: string;
  parent_comment_id?: string;
  likes_count: number;
  created_at: string;
  updated_at: string;
  user?: {
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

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

  if (req.method === 'GET') {
    // Fetch comments for a TipSnap
    const { tipsnapId, parentCommentId, page = '1', limit = '20' } = req.query;
    
    if (!tipsnapId) {
      return res.status(400).json({ error: 'Missing tipsnapId' });
    }
    
    try {
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;
      
      let query = supabase
        .from('tipsnaps_comments')
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .eq('tipsnap_id', tipsnapId as string)
        .order('created_at', { ascending: false })
        .range(offset, offset + limitNum - 1);

      // Filter by parent comment for replies
      if (parentCommentId) {
        query = query.eq('parent_comment_id', parentCommentId as string);
      } else {
        // Only get top-level comments (no parent)
        query = query.is('parent_comment_id', null);
      }

      const { data: comments, error } = await query;

      if (error) {
        console.error('Error fetching TipSnap comments:', error);
        return res.status(500).json({ error: 'Failed to fetch comments' });
      }

      return res.status(200).json({ 
        success: true, 
        comments: comments || [],
        hasMore: (comments?.length || 0) === limitNum
      });
    } catch (error) {
      console.error('Error in GET /api/tipsnaps/comments:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method === 'POST') {
    // Create a new comment
    const { tipsnapId, content, parentCommentId } = req.body;
    
    if (!tipsnapId || !content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (content.length > 1000) {
      return res.status(400).json({ error: 'Comment too long (max 1000 characters)' });
    }

    try {
      // First verify the TipSnap exists and is accessible
      const { data: tipsnap, error: tipsnapError } = await supabase
        .from('tipsnaps')
        .select('id, is_private, user_id')
        .eq('id', tipsnapId)
        .single();

      if (tipsnapError || !tipsnap) {
        return res.status(404).json({ error: 'TipSnap not found' });
      }

      // Check if it's a private TipSnap (only creator can comment)
      if (tipsnap.is_private && tipsnap.user_id !== user.id) {
        return res.status(403).json({ error: 'Cannot comment on private TipSnap' });
      }

      // If replying to a comment, verify parent comment exists
      if (parentCommentId) {
        const { data: parentComment, error: parentError } = await supabase
          .from('tipsnaps_comments')
          .select('id, tipsnap_id')
          .eq('id', parentCommentId)
          .eq('tipsnap_id', tipsnapId)
          .single();

        if (parentError || !parentComment) {
          return res.status(400).json({ error: 'Parent comment not found' });
        }
      }

      // Create the comment
      const { data: comment, error: commentError } = await supabase
        .from('tipsnaps_comments')
        .insert({
          tipsnap_id: tipsnapId,
          user_id: user.id,
          content: content.trim(),
          parent_comment_id: parentCommentId || null
        })
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .single();

      if (commentError) {
        console.error('Error creating TipSnap comment:', commentError);
        return res.status(500).json({ error: 'Failed to create comment' });
      }

      // Update comments count on TipSnap
      await supabase.rpc('increment_tipsnap_comments', { tipsnap_id: tipsnapId });

      return res.status(201).json({ 
        success: true, 
        comment: comment as TipSnapComment
      });
    } catch (error) {
      console.error('Error in POST /api/tipsnaps/comments:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method === 'PUT') {
    // Update a comment (only own comments)
    const { commentId, content } = req.body;
    
    if (!commentId || !content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (content.length > 1000) {
      return res.status(400).json({ error: 'Comment too long (max 1000 characters)' });
    }

    try {
      const { data: comment, error: commentError } = await supabase
        .from('tipsnaps_comments')
        .update({
          content: content.trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', commentId)
        .eq('user_id', user.id) // Ensure user can only edit their own comments
        .select(`
          *,
          user:profiles(username, display_name, avatar_url)
        `)
        .single();

      if (commentError) {
        if (commentError.code === 'PGRST116') {
          return res.status(404).json({ error: 'Comment not found or not authorized to edit' });
        }
        console.error('Error updating TipSnap comment:', commentError);
        return res.status(500).json({ error: 'Failed to update comment' });
      }

      return res.status(200).json({ 
        success: true, 
        comment: comment as TipSnapComment
      });
    } catch (error) {
      console.error('Error in PUT /api/tipsnaps/comments:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  if (req.method === 'DELETE') {
    // Delete a comment (only own comments)
    const { commentId } = req.query;
    
    if (!commentId) {
      return res.status(400).json({ error: 'Missing commentId' });
    }

    try {
      // First get the comment to verify ownership and get tipsnap_id
      const { data: comment, error: fetchError } = await supabase
        .from('tipsnaps_comments')
        .select('id, tipsnap_id, user_id')
        .eq('id', commentId)
        .single();

      if (fetchError || !comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      if (comment.user_id !== user.id) {
        return res.status(403).json({ error: 'Not authorized to delete this comment' });
      }

      // Delete the comment
      const { error: deleteError } = await supabase
        .from('tipsnaps_comments')
        .delete()
        .eq('id', commentId);

      if (deleteError) {
        console.error('Error deleting TipSnap comment:', deleteError);
        return res.status(500).json({ error: 'Failed to delete comment' });
      }

      // Update comments count on TipSnap
      await supabase.rpc('decrement_tipsnap_comments', { tipsnap_id: comment.tipsnap_id });

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error('Error in DELETE /api/tipsnaps/comments:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
