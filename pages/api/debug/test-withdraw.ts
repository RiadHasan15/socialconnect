import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Supabase server not configured' });
    }

    // Check if user is a creator
    const { data: profile, error: profileError } = await supabaseServer
      .from('profiles')
      .select('id, username, is_creator')
      .eq('id', user_id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    if (!profile.is_creator) {
      return res.status(400).json({ error: 'User is not a creator' });
    }

    // Check creator balance
    const { data: balance, error: balanceError } = await supabaseServer
      .from('creator_balances')
      .select('*')
      .eq('creator_id', user_id)
      .single();

    if (balanceError) {
      return res.status(404).json({ error: 'Creator balance not found' });
    }

    // Check recent payouts
    const { data: payouts, error: payoutsError } = await supabaseServer
      .from('payouts')
      .select('*')
      .eq('creator_id', user_id)
      .order('created_at', { ascending: false })
      .limit(5);

    const result = {
      user: {
        id: profile.id,
        username: profile.username,
        is_creator: profile.is_creator
      },
      balance: {
        available_amount: balance.available_amount,
        currency: balance.currency,
        created_at: balance.created_at
      },
      recent_payouts: payouts || [],
      withdraw_status: {
        can_withdraw: balance.available_amount > 0,
        available_amount: balance.available_amount,
        minimum_payout: 100, // £1.00 in minor units
        meets_minimum: balance.available_amount >= 100
      }
    };

    return res.status(200).json(result);

  } catch (error) {
    console.error('Error in test-withdraw:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
