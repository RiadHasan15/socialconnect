import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
    // Get user's referral statistics
    const { data: referrals, error: referralsError } = await supabase
      .from('referrals')
      .select('*')
      .eq('referrer_id', user.id);

    if (referralsError) {
      return res.status(500).json({ error: referralsError.message });
    }

    const totalReferrals = referrals?.length || 0;
    const completedReferrals = referrals?.filter(r => r.status === 'completed').length || 0;
    const pendingReferrals = referrals?.filter(r => r.status === 'pending').length || 0;
    const invalidReferrals = referrals?.filter(r => r.status === 'invalid').length || 0;
    
    const totalRubiesEarned = referrals
      ?.filter(r => r.status === 'completed' && r.reward_processed)
      .reduce((sum, r) => sum + (r.ruby_reward_amount || 0), 0) || 0;

    const pendingRubies = referrals
      ?.filter(r => r.status === 'completed' && !r.reward_processed)
      .reduce((sum, r) => sum + (r.ruby_reward_amount || 0), 0) || 0;

    // Get conversion rate (successful referrals / total referrals)
    const conversionRate = totalReferrals > 0 ? (completedReferrals / totalReferrals) * 100 : 0;

    // Get recent referral activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentReferrals = referrals?.filter(r => 
      new Date(r.created_at) >= thirtyDaysAgo
    ).length || 0;

    const recentCompletions = referrals?.filter(r => 
      r.completed_at && new Date(r.completed_at) >= thirtyDaysAgo
    ).length || 0;

    return res.json({
      total_referrals: totalReferrals,
      completed_referrals: completedReferrals,
      pending_referrals: pendingReferrals,
      invalid_referrals: invalidReferrals,
      total_rubies_earned: totalRubiesEarned,
      pending_rubies: pendingRubies,
      conversion_rate: Math.round(conversionRate * 100) / 100,
      recent_referrals_30d: recentReferrals,
      recent_completions_30d: recentCompletions,
      average_reward: completedReferrals > 0 ? Math.round(totalRubiesEarned / completedReferrals) : 0
    });

  } catch (error) {
    console.error('Error getting referral stats:', error);
    return res.status(500).json({ error: 'Failed to get referral statistics' });
  }
}