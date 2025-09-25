import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, amount = 85 } = req.body; // 25+25+25+10 from your tip history
    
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

    // Get current creator balance
    const { data: currentBalance, error: balanceError } = await supabaseServer
      .from('creator_balances')
      .select('available_amount, total_earned')
      .eq('creator_id', user_id)
      .single();

    const currentAvailable = currentBalance?.available_amount || 0;
    const currentTotalEarned = currentBalance?.total_earned || 0;

    // Update creator balance
    const { data: updatedBalance, error: updateError } = await supabaseServer
      .from('creator_balances')
      .upsert({
        creator_id: user_id,
        available_amount: currentAvailable + amount,
        currency: 'GBP',
        total_earned: currentTotalEarned + amount
      }, { 
        onConflict: 'creator_id',
        ignoreDuplicates: false 
      })
      .select()
      .single();

    if (updateError) {
      console.error('Error updating creator balance:', updateError);
      return res.status(500).json({ error: 'Failed to update creator balance' });
    }

    const result = {
      user: {
        id: profile.id,
        username: profile.username,
        is_creator: profile.is_creator
      },
      balance_update: {
        previous_available: currentAvailable,
        previous_total: currentTotalEarned,
        added_amount: amount,
        new_available: updatedBalance.available_amount,
        new_total: updatedBalance.total_earned
      }
    };

    return res.status(200).json(result);

  } catch (error) {
    console.error('Error in fix-creator-balance:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
