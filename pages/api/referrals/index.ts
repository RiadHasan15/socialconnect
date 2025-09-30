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
    console.error('Referrals API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/referrals - Get user's referrals
async function handleGet(req: NextApiRequest, res: NextApiResponse, userId: string) {
  try {
    // First, try a simple query without joins
    const { data: referrals, error } = await supabase
      .from('referrals')
      .select('*')
      .eq('referrer_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Referrals query error:', error);
      return res.status(500).json({ error: error.message });
    }

    // Add is_valid field if it doesn't exist in the data
    const processedReferrals = (referrals || []).map(referral => ({
      ...referral,
      is_valid: referral.is_valid !== undefined ? referral.is_valid : (referral.status === 'pending' || referral.status === 'completed')
    }));

    return res.json({ referrals: processedReferrals });
  } catch (error) {
    console.error('Unexpected error in referrals API:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/referrals - Create new referral link
async function handlePost(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { campaign_id } = req.body;

  try {
    // Generate a unique referral code
    const generateCode = () => {
      return Math.random().toString(36).substring(2, 10).toUpperCase();
    };

    let referralCode = generateCode();
    let codeExists = true;
    let attempts = 0;

    // Ensure the code is unique
    while (codeExists && attempts < 10) {
      const { data } = await supabase
        .from('referrals')
        .select('id')
        .eq('referral_code', referralCode)
        .single();
      
      if (!data) {
        codeExists = false;
      } else {
        referralCode = generateCode();
        attempts++;
      }
    }

    if (codeExists) {
      return res.status(500).json({ error: 'Failed to generate unique referral code' });
    }

    // Create the referral record
    const { data: referral, error } = await supabase
      .from('referrals')
      .insert({
        referrer_id: userId,
        referral_code: referralCode,
        status: 'pending',
        ruby_reward_amount: 300,
        reward_processed: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating referral:', error);
      return res.status(400).json({ error: error.message });
    }

    return res.json({
      referral_code: referralCode,
      id: referral.id,
      status: referral.status
    });
  } catch (error) {
    console.error('Error creating referral:', error);
    return res.status(500).json({ error: 'Failed to create referral link' });
  }
}