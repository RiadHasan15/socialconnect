import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;
  const { code } = req.query;

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Referral code is required' });
  }

  try {
    switch (method) {
      case 'GET':
        return await handleValidate(req, res, code);
      default:
        res.setHeader('Allow', ['GET']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Referral validation API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/referrals/validate/[code] - Validate referral code
async function handleValidate(req: NextApiRequest, res: NextApiResponse, code: string) {
  const { data: referral, error } = await supabase
    .from('referrals')
    .select(`
      *,
      referrer:profiles!referrals_referrer_id_fkey(username, display_name, avatar_url),
      campaign:referral_campaigns(name, description, bonus_rubies)
    `)
    .eq('code', code)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  if (!referral) {
    return res.status(404).json({ error: 'Invalid or inactive referral code' });
  }

  // Check if referral has reached max uses
  if (referral.max_uses && referral.uses >= referral.max_uses) {
    return res.status(400).json({ error: 'Referral code has reached maximum uses' });
  }

  // Check if referral has expired
  if (referral.expires_at && new Date() > new Date(referral.expires_at)) {
    return res.status(400).json({ error: 'Referral code has expired' });
  }

  return res.json({ 
    valid: true, 
    referral,
    bonus_rubies: referral.campaign?.bonus_rubies || referral.reward_rubies 
  });
}