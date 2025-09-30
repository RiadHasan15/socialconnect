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
      case 'POST':
        return await handleConvert(req, res, user.id);
      default:
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Ruby convert API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/ruby/convert - Convert Rubies to coins
async function handleConvert(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { ruby_amount } = req.body;

  if (!ruby_amount || typeof ruby_amount !== 'number' || ruby_amount <= 0) {
    return res.status(400).json({ 
      error: 'Valid ruby_amount is required (positive number)' 
    });
  }

  try {
    // Call stored procedure to convert Rubies to coins
    const { data, error } = await supabase.rpc('convert_rubies_to_coins', {
      p_user_id: userId,
      p_ruby_amount: ruby_amount
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json(data);
  } catch (error) {
    console.error('Error converting Rubies:', error);
    return res.status(500).json({ error: 'Failed to convert Rubies to coins' });
  }
}