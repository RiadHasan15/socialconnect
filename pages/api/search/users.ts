import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth, AuthenticatedUser } from '../../../helpers/apiAuth';
import { supabaseServer } from '../../../helpers/supabaseServer';
import { z } from 'zod';

// Simple search schema - just query and type
const searchSchema = z.object({
  q: z.string().min(1, 'Search query is required').max(100, 'Search query too long'),
  type: z.enum(['users', 'all']).optional().default('all')
});

async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  const { method } = req;

  if (method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${method} not allowed` });
  }

  try {
    const { q: query, type } = searchSchema.parse(req.query);
    
    // Keep it simple - just search users by username and display name
    const { data: users, error } = await supabaseServer
      .from('profiles')
      .select(`
        id,
        username,
        display_name,
        avatar_url,
        bio,
        plan,
        is_creator,
        follower_count
      `)
      .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
      .limit(20)
      .order('follower_count', { ascending: false }); // Show popular users first

    if (error) {
      console.error('Search error:', error);
      return res.status(500).json({ error: 'Search failed' });
    }

    return res.status(200).json({
      success: true,
      data: {
        users: users || [],
        query,
        total: users?.length || 0
      }
    });

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ 
        error: 'Invalid search parameters', 
        details: error.errors 
      });
    }
    
    console.error('Search error:', error);
    return res.status(500).json({ 
      error: 'Search failed',
      message: error.message 
    });
  }
}

export default withAuth(handler);