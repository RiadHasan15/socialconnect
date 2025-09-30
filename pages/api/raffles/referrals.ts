import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schemas
const generateReferralSchema = z.object({
  raffle_id: z.string().uuid().optional(),
});

const trackSignupSchema = z.object({
  referral_code: z.string().min(1),
});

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
        return await handleGetReferrals(req, res, user.id);
      case 'POST':
        return await handleCreateReferral(req, res, user.id);
      default:
        res.setHeader('Allow', ['GET', 'POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Referral API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/raffles/referrals - Get user's referrals and stats
async function handleGetReferrals(req: NextApiRequest, res: NextApiResponse, userId: string) {
  // Get user's referral links
  const { data: referralLinks, error: linksError } = await supabase
    .from('referral_links')
    .select(`
      *,
      raffle:raffles(title, status, end_time)
    `)
    .eq('user_id', userId)
    .eq('is_active', true);

  if (linksError) {
    return res.status(500).json({ error: linksError.message });
  }

  // Get referral stats
  const { data: referralStats, error: statsError } = await supabase
    .from('referrals')
    .select(`
      id,
      referral_code,
      signup_at,
      profile_completed_at,
      raffle_id,
      raffle:raffles(title)
    `)
    .eq('referrer_id', userId);

  if (statsError) {
    return res.status(500).json({ error: statsError.message });
  }

  // Calculate stats
  const totalReferrals = referralStats?.length || 0;
  const completedReferrals = referralStats?.filter(r => r.profile_completed_at).length || 0;
  const pendingReferrals = totalReferrals - completedReferrals;

  return res.json({
    referral_links: referralLinks,
    referral_stats: referralStats,
    summary: {
      total_referrals: totalReferrals,
      completed_referrals: completedReferrals,
      pending_referrals: pendingReferrals,
      success_rate: totalReferrals > 0 ? (completedReferrals / totalReferrals * 100).toFixed(1) : 0
    }
  });
}

// POST /api/raffles/referrals - Generate new referral link
async function handleCreateReferral(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const validation = generateReferralSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: 'Invalid request data', 
      details: validation.error.errors 
    });
  }

  const { raffle_id } = validation.data;

  // Call Supabase function to generate referral code
  const { data, error } = await supabase.rpc('generate_referral_code', {
    p_raffle_id: raffle_id || null
  });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const result = data as { success: boolean; error?: string; [key: string]: any };

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  // Generate full referral URL
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const referralUrl = `${baseUrl}/signup?ref=${result.referral_code}`;

  return res.json({
    ...result,
    referral_url: referralUrl,
    share_message: raffle_id 
      ? `Join this amazing raffle and earn entries! Use my referral link: ${referralUrl}`
      : `Join SocialConnect and discover amazing content creators! Use my referral link: ${referralUrl}`
  });
}