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

    // Get user profile
    const { data: profile, error: profileError } = await supabaseServer
      .from('profiles')
      .select('id, username, coin_balance')
      .eq('id', user_id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    // Get user wallet
    const { data: wallet, error: walletError } = await supabaseServer
      .from('wallets')
      .select('user_id, coin_balance')
      .eq('user_id', user_id)
      .single();

    if (walletError) {
      return res.status(404).json({ error: 'User wallet not found' });
    }

    // Get recent ledger entries
    const { data: recentEntries, error: ledgerError } = await supabaseServer
      .from('ledger_entries')
      .select('id, type, amount, currency, created_at, metadata')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false })
      .limit(5);

    const result = {
      user: {
        id: profile.id,
        username: profile.username
      },
      balances: {
        profile: profile.coin_balance,
        wallet: wallet.coin_balance,
        in_sync: profile.coin_balance === wallet.coin_balance
      },
      recent_transactions: recentEntries || [],
      sync_status: {
        profile_balance: profile.coin_balance,
        wallet_balance: wallet.coin_balance,
        difference: profile.coin_balance - wallet.coin_balance,
        needs_sync: profile.coin_balance !== wallet.coin_balance
      }
    };

    return res.status(200).json(result);

  } catch (error) {
    console.error('Error in check-balance-sync:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
