import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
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
    const { campaign_id } = req.body;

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
        referrer_id: user.id,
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

    // Generate referral URL
    const baseUrl = req.headers.host ? `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}` : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const referralUrl = `${baseUrl}/signup?ref=${referralCode}`;

    return res.json({
      referral_code: referralCode,
      referral_url: referralUrl,
      campaign_id: campaign_id || null,
      id: referral.id,
      status: referral.status
    });

  } catch (error) {
    console.error('Error creating referral:', error);
    return res.status(500).json({ error: 'Failed to create referral link' });
  }
}