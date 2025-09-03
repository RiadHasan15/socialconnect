import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { postId } = req.body;
  
  if (!postId) {
    return res.status(400).json({ error: 'Missing postId' });
  }

  // Get auth token from Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.substring(7); // Remove 'Bearer ' prefix
  
  // Create Supabase client with user's token
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  });

  // Check if like exists
  const { data: existing, error: selectError } = await supabase
    .from('post_likes')
    .select('id')
    .eq('post_id', postId)
    .single();

  if (selectError && selectError.code !== 'PGRST116') {
    console.error('Error checking existing like:', selectError);
    return res.status(500).json({ error: selectError.message });
  }

  let newLikeStatus: boolean;

  if (existing) {
    // Unlike - delete the existing like
    const { error: deleteError } = await supabase
      .from('post_likes')
      .delete()
      .eq('id', existing.id);
    
    if (deleteError) {
      console.error('Error deleting like:', deleteError);
      return res.status(500).json({ error: deleteError.message });
    }
    newLikeStatus = false;
  } else {
    // Like - insert new like
    const { error: insertError } = await supabase
      .from('post_likes')
      .insert({ post_id: postId });
    
    if (insertError) {
      console.error('Error inserting like:', insertError);
      return res.status(500).json({ error: insertError.message });
    }
    newLikeStatus = true;
  }

  // Get updated like count
  const { count: likeCount, error: countError } = await supabase
    .from('post_likes')
    .select('*', { count: 'exact', head: true })
    .eq('post_id', postId);

  if (countError) {
    console.error('Error getting like count:', countError);
    // Still return success but without count
    return res.status(200).json({ liked: newLikeStatus });
  }

  return res.status(200).json({ 
    liked: newLikeStatus, 
    likeCount: likeCount || 0 
  });
}
