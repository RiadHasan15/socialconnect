import { NextApiRequest, NextApiResponse } from 'next';
import supabase from '../../utils/supabase/client';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('Testing posts access...');
    
    // Test basic posts query
    const { data: posts, error, count } = await supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .limit(5);

    console.log('Posts query result:', { posts, error, count });

    if (error) {
      console.error('Posts query error:', error);
      return res.status(500).json({ 
        error: 'Database error', 
        details: error,
        message: error.message 
      });
    }

    // Test posts with profile join
    const { data: postsWithProfiles, error: profileError } = await supabase
      .from('posts')
      .select(`
        *,
        profiles!user_id (
          id,
          username,
          display_name,
          avatar_url,
          plan
        )
      `)
      .limit(3);

    console.log('Posts with profiles result:', { postsWithProfiles, profileError });

    return res.status(200).json({
      success: true,
      totalPosts: count,
      posts: posts,
      postsWithProfiles: postsWithProfiles,
      profileError: profileError
    });

  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      message: error.message 
    });
  }
}
