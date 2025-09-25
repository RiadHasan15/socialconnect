import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    console.log('🔍 Checking creator balance for user:', user_id);

    // Check if user exists and is a creator
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, username, is_creator')
      .eq('id', user_id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('👤 User profile:', profile);

    // Check creator_balances table
    const { data: creatorBalance, error: balanceError } = await supabase
      .from('creator_balances')
      .select('*')
      .eq('creator_id', user_id)
      .single();

    if (balanceError && balanceError.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('❌ Error fetching creator balance:', balanceError);
      return res.status(500).json({ error: 'Failed to fetch creator balance', details: balanceError });
    }

    console.log('💰 Creator balance:', creatorBalance);

    // Check recent ledger entries for tips
    const { data: recentTips, error: tipsError } = await supabase
      .from('ledger_entries')
      .select('*')
      .eq('creator_id', user_id)
      .eq('type', 'coin_credit')
      .order('created_at', { ascending: false })
      .limit(5);

    if (tipsError) {
      console.error('❌ Error fetching recent tips:', tipsError);
    } else {
      console.log('📝 Recent tips:', recentTips);
    }

    return res.status(200).json({
      success: true,
      user: profile,
      creatorBalance: creatorBalance || null,
      recentTips: recentTips || [],
      hasCreatorBalance: !!creatorBalance
    });

  } catch (error) {
    console.error('❌ Error in check-creator-balance:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}
