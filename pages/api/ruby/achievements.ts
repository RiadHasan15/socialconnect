import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  // Get user from auth header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  try {
    switch (method) {
      case 'GET':
        return await handleGet(req, res, user.id);
      case 'POST':
        return await handlePost(req, res, user.id);
      default:
        res.setHeader('Allow', ['GET', 'POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Ruby achievements API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/ruby/achievements - Get user's achievements
async function handleGet(req: NextApiRequest, res: NextApiResponse, userId: string) {
  // Return static achievements for now
  const achievements = [
    {
      id: 'first_referral',
      name: 'First Referral',
      description: 'Successfully refer your first friend',
      ruby_reward: 100,
      icon: '🎯',
      completed: false,
      completed_at: null,
      progress: 0,
      requirement: 1
    },
    {
      id: 'referral_master',
      name: 'Referral Master',
      description: 'Successfully refer 10 friends',
      ruby_reward: 1000,
      icon: '👑',
      completed: false,
      completed_at: null,
      progress: 0,
      requirement: 10
    },
    {
      id: 'ruby_collector',
      name: 'Ruby Collector',
      description: 'Earn 1000 total rubies',
      ruby_reward: 500,
      icon: '💎',
      completed: false,
      completed_at: null,
      progress: 0,
      requirement: 1000
    },
    {
      id: 'social_butterfly',
      name: 'Social Butterfly',
      description: 'Complete your profile',
      ruby_reward: 200,
      icon: '🦋',
      completed: false,
      completed_at: null,
      progress: 0,
      requirement: 1
    }
  ];

  return res.json({ achievements });
}

// POST /api/ruby/achievements/award - Award achievement (internal endpoint)
async function handlePost(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { achievement_id, progress } = req.body;

  if (!achievement_id) {
    return res.status(400).json({ error: 'Achievement ID is required' });
  }

  // This would typically update the user's achievement progress
  // For now, return success
  return res.json({
    message: 'Achievement progress updated',
    achievement_id,
    progress: progress || 1,
    awarded: false // Set to true if achievement was completed
  });
}