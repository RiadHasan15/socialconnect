import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, add_amount } = req.body;

    if (!user_id || !add_amount) {
      return res.status(400).json({ error: 'user_id and add_amount are required' });
    }

    console.log('🧪 Testing creator balance update for user:', user_id, 'adding:', add_amount, 'pence');

    // Get current creator balance
    const { data: currentCreatorBalance, error: fetchError } = await supabase
      .from('creator_balances')
      .select('available_amount, currency')
      .eq('creator_id', user_id)
      .single();

    if (fetchError) {
      console.error('❌ Error fetching creator balance:', fetchError);
      return res.status(500).json({ error: 'Failed to fetch creator balance', details: fetchError });
    }

    const currentAvailable = currentCreatorBalance?.available_amount || 0;
    const newAmount = currentAvailable + add_amount;

    console.log('💰 Current balance:', currentAvailable, 'pence');
    console.log('💰 Adding:', add_amount, 'pence');
    console.log('💰 New balance:', newAmount, 'pence');

    // Update creator balance
    const { error: updateError } = await supabase
      .from('creator_balances')
      .upsert({
        creator_id: user_id,
        available_amount: newAmount,
        currency: 'GBP'
      }, { 
        onConflict: 'creator_id',
        ignoreDuplicates: false 
      });

    if (updateError) {
      console.error('❌ Error updating creator balance:', updateError);
      return res.status(500).json({ error: 'Failed to update creator balance', details: updateError });
    }

    console.log('✅ Creator balance updated successfully!');

    return res.status(200).json({
      success: true,
      previous_amount: currentAvailable,
      added_amount: add_amount,
      new_amount: newAmount,
      new_gbp: (newAmount / 100).toFixed(2)
    });

  } catch (error) {
    console.error('❌ Error in test-creator-balance-update:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}
