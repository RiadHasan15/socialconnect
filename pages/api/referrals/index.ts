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
  const { data: referrals, error } = await supabase
    .from('referrals')
    .select(`
      *,
      referred_user:profiles!referrals_referred_id_fkey(username, display_name, avatar_url)
    `)
    .eq('referrer_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json({ referrals: referrals || [] });
}

// POST /api/referrals - Create new referral link
async function handlePost(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { campaign_id } = req.body;

  try {
    // Call stored procedure to create referral
    const { data, error } = await supabase.rpc('create_referral', {
      referrer_user_id: userId,
      campaign_id: campaign_id || null
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(data);
  } catch (error) {
    console.error('Error creating referral:', error);
    return res.status(500).json({ error: 'Failed to create referral link' });
  }
}