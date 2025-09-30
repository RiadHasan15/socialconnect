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
      default:
        res.setHeader('Allow', ['GET']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Achievements API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/achievements - Get user's achievements
async function handleGet(req: NextApiRequest, res: NextApiResponse, userId: string) {
  // Get user achievements
  const { data: userAchievements, error: achievementsError } = await supabase
    .from('user_achievements')
    .select(`
      *,
      achievement:achievements(*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (achievementsError) {
    return res.status(500).json({ error: achievementsError.message });
  }

  // Get all available achievements to show progress
  const { data: allAchievements, error: allError } = await supabase
    .from('achievements')
    .select('*')
    .eq('is_active', true)
    .order('category', { ascending: true });

  if (allError) {
    return res.status(500).json({ error: allError.message });
  }

  // Map achievements with earned status
  const achievementsWithStatus = (allAchievements || []).map(achievement => {
    const userAchievement = (userAchievements || []).find(
      ua => ua.achievement_id === achievement.id
    );

    return {
      ...achievement,
      earned: !!userAchievement,
      earned_at: userAchievement?.created_at || null,
      progress: userAchievement?.progress || 0
    };
  });

  return res.json({ 
    achievements: achievementsWithStatus,
    total_earned: userAchievements?.length || 0,
    total_available: allAchievements?.length || 0
  });
}