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
    console.error('Ruby balance API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/ruby/balance - Get user's Ruby balance
async function handleGet(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { data: balance, error } = await supabase
    .from('ruby_balances')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  // Return default balance if none exists
  const rubyBalance = balance || {
    id: `default_${userId}`,
    user_id: userId,
    balance: 0,
    total_earned: 0,
    total_spent: 0,
    total_converted: 0,
    referral_bonus: 0,
    profile_bonus: 0,
    login_streak_bonus: 0,
    content_bonus: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  return res.json(rubyBalance);
}