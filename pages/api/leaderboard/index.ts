import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET':
        return await handleGet(req, res);
      default:
        res.setHeader('Allow', ['GET']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Leaderboard API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/leaderboard - Get referral leaderboard
async function handleGet(req: NextApiRequest, res: NextApiResponse) {
  const { type = 'referrals', period = 'all_time', limit = '50' } = req.query;

  let query = supabase
    .from('profiles')
    .select(`
      id,
      username,
      display_name,
      avatar_url,
      created_at
    `)
    .limit(parseInt(limit as string));

  // Add different aggregations based on type
  switch (type) {
    case 'referrals':
      // Get users with most successful referrals
      const { data: referralLeaderboard, error: refError } = await supabase
        .from('referrals')
        .select(`
          referrer_id,
          referrer:profiles!referrals_referrer_id_fkey(
            id, username, display_name, avatar_url
          )
        `)
        .eq('status', 'completed')
        .not('referrer', 'is', null);

      if (refError) {
        return res.status(500).json({ error: refError.message });
      }

      // Count referrals per user
      const referralCounts = (referralLeaderboard || []).reduce((acc: any, ref) => {
        const userId = ref.referrer_id;
        if (!acc[userId]) {
          acc[userId] = {
            user: ref.referrer,
            count: 0
          };
        }
        acc[userId].count++;
        return acc;
      }, {});

      const sortedReferrals = Object.values(referralCounts)
        .sort((a: any, b: any) => b.count - a.count)
        .slice(0, parseInt(limit as string));

      return res.json({
        leaderboard: sortedReferrals,
        type: 'referrals',
        period
      });

    case 'rubies':
      // Get users with most Rubies earned
      const { data: rubyLeaderboard, error: rubyError } = await supabase
        .from('ruby_balances')
        .select(`
          user_id,
          lifetime_earned,
          user:profiles(id, username, display_name, avatar_url)
        `)
        .order('lifetime_earned', { ascending: false })
        .limit(parseInt(limit as string));

      if (rubyError) {
        return res.status(500).json({ error: rubyError.message });
      }

      return res.json({
        leaderboard: (rubyLeaderboard || []).map(entry => ({
          user: entry.user,
          count: entry.lifetime_earned
        })),
        type: 'rubies',
        period
      });

    case 'achievements':
      // Get users with most achievements
      const { data: achievementLeaderboard, error: achError } = await supabase
        .from('user_achievements')
        .select(`
          user_id,
          user:profiles(id, username, display_name, avatar_url)
        `);

      if (achError) {
        return res.status(500).json({ error: achError.message });
      }

      // Count achievements per user
      const achievementCounts = (achievementLeaderboard || []).reduce((acc: any, ach) => {
        const userId = ach.user_id;
        if (!acc[userId]) {
          acc[userId] = {
            user: ach.user,
            count: 0
          };
        }
        acc[userId].count++;
        return acc;
      }, {});

      const sortedAchievements = Object.values(achievementCounts)
        .sort((a: any, b: any) => b.count - a.count)
        .slice(0, parseInt(limit as string));

      return res.json({
        leaderboard: sortedAchievements,
        type: 'achievements',
        period
      });

    default:
      return res.status(400).json({ error: 'Invalid leaderboard type' });
  }
}