import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, amount = 85 } = req.body; // Based on your tip history (25+25+25+10)
    
    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Supabase server not configured' });
    }

    console.log('🔍 Debug: Fixing creator balance for user:', user_id, 'with amount:', amount);

    // Check if user is a creator
    const { data: profile, error: profileError } = await supabaseServer
      .from('profiles')
      .select('id, username, is_creator')
      .eq('id', user_id)
      .single();

    if (profileError) {
      console.error('❌ Profile error:', profileError);
      return res.status(404).json({ error: 'User profile not found', details: profileError.message });
    }

    if (!profile) {
      return res.status(404).json({ error: 'No profile found for user' });
    }

    if (!profile.is_creator) {
      return res.status(400).json({ error: 'User is not a creator' });
    }

    console.log('✅ Profile found:', profile.username, 'is_creator:', profile.is_creator);

    // Convert coins to pence (85 coins = 81 pence = £0.81)
    const amountInPence = Math.round(amount * 0.95);
    console.log('💰 Converting', amount, 'coins to', amountInPence, 'pence');

    // Get current creator balance (only available_amount exists)
    const { data: currentBalance, error: balanceError } = await supabaseServer
      .from('creator_balances')
      .select('available_amount')
      .eq('creator_id', user_id)
      .single();

    console.log('📊 Current balance:', currentBalance, 'Error:', balanceError);

    const currentAvailable = currentBalance?.available_amount || 0;

    // Update creator balance (only update available_amount)
    const { data: updatedBalance, error: updateError } = await supabaseServer
      .from('creator_balances')
      .upsert({
        creator_id: user_id,
        available_amount: currentAvailable + amountInPence,
        currency: 'GBP'
      }, { 
        onConflict: 'creator_id',
        ignoreDuplicates: false 
      })
      .select()
      .single();

    if (updateError) {
      console.error('❌ Update error:', updateError);
      return res.status(500).json({ error: 'Failed to update creator balance', details: updateError.message });
    }

    console.log('✅ Balance updated successfully:', updatedBalance);

    const result = {
      success: true,
      user: {
        id: profile.id,
        username: profile.username,
        is_creator: profile.is_creator
      },
      balance_update: {
        previous_available: currentAvailable,
        previous_gbp: (currentAvailable / 100).toFixed(2),
        added_amount: amountInPence,
        new_available: updatedBalance.available_amount,
        new_gbp: (updatedBalance.available_amount / 100).toFixed(2)
      }
    };

    return res.status(200).json(result);

  } catch (error) {
    console.error('❌ Unexpected error in fix-creator-balance-simple:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}
