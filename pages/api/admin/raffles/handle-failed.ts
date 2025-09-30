import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Helper to verify admin access
async function verifyAdmin(userId: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .single();
    
  return profile?.is_admin === true;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get user from auth header
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No authorization header' });
  }

  const token = authHeader.replace('Bearer ', '');
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);

  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Verify admin access
  const isAdmin = await verifyAdmin(user.id);
  if (!isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const { raffle_id } = req.body;

  if (!raffle_id) {
    return res.status(400).json({ error: 'Raffle ID is required' });
  }

  try {
    // Call the stored procedure to handle failed raffle
    const { data, error } = await supabase.rpc('handle_failed_raffle', {
      p_raffle_id: raffle_id,
      p_admin_id: user.id
    });

    if (error) {
      console.error('Handle failed raffle error:', error);
      return res.status(500).json({ error: 'Failed to handle failed raffle' });
    }

    if (!data.success) {
      return res.status(400).json(data);
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error('Unexpected error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}