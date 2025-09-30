import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { raffle_id } = req.query;

  if (!raffle_id) {
    return res.status(400).json({ error: 'Raffle ID is required' });
  }

  try {
    // Call the stored procedure
    const { data, error } = await supabase.rpc('check_raffle_completion_eligibility', {
      p_raffle_id: raffle_id
    });

    if (error) {
      console.error('Eligibility check error:', error);
      return res.status(500).json({ error: 'Failed to check raffle eligibility' });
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