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
    console.error('Ruby tasks API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/ruby/tasks - Get available ruby tasks
async function handleGet(req: NextApiRequest, res: NextApiResponse, userId: string) {
  // Return static tasks for now
  const tasks = [
    {
      id: 'daily_login',
      name: 'Daily Login',
      description: 'Log in to SocialConnect',
      ruby_reward: 10,
      icon: '📅',
      type: 'daily',
      completed_today: false,
      streak: 0,
      max_streak: 30,
      streak_bonus: 5
    },
    {
      id: 'create_post',
      name: 'Create Content',
      description: 'Share a post with the community',
      ruby_reward: 25,
      icon: '✍️',
      type: 'action',
      completed: false,
      daily_limit: 3,
      today_count: 0
    },
    {
      id: 'tip_creator',
      name: 'Support Creators',
      description: 'Tip a content creator',
      ruby_reward: 15,
      icon: '💝',
      type: 'action',
      completed: false,
      daily_limit: 5,
      today_count: 0
    },
    {
      id: 'refer_friend',
      name: 'Invite Friends',
      description: 'Refer a friend to join SocialConnect',
      ruby_reward: 300,
      icon: '👥',
      type: 'referral',
      completed: false,
      total_referrals: 0
    }
  ];

  return res.json({ tasks });
}

// POST /api/ruby/tasks - Create or update task progress
async function handlePost(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { task_id, progress } = req.body;

  if (!task_id) {
    return res.status(400).json({ error: 'Task ID is required' });
  }

  // This would typically update the user's task progress
  // For now, return success
  return res.json({
    message: 'Task progress updated',
    task_id,
    progress: progress || 1,
    completed: false // Set to true if task was completed
  });
}