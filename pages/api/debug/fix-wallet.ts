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

    // Check if user exists in profiles
    const { data: profile, error: profileError } = await supabaseServer
      .from('profiles')
      .select('id, coin_balance')
      .eq('id', user_id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    // Check if wallet exists
    const { data: wallet, error: walletError } = await supabaseServer
      .from('wallets')
      .select('user_id, coin_balance')
      .eq('user_id', user_id)
      .single();

    if (walletError && walletError.code === 'PGRST116') {
      // Wallet doesn't exist, create it
      const { error: createError } = await supabaseServer
        .from('wallets')
        .insert({
          user_id: user_id,
          coin_balance: profile.coin_balance || 0,
          hold_balance: 0
        });

      if (createError) {
        console.error('Error creating wallet:', createError);
        return res.status(500).json({ error: 'Failed to create wallet' });
      }

      return res.status(200).json({
        message: 'Wallet created successfully',
        profile_balance: profile.coin_balance,
        wallet_created: true
      });
    } else if (walletError) {
      console.error('Error checking wallet:', walletError);
      return res.status(500).json({ error: 'Error checking wallet' });
    }

    // Wallet exists, check if it's synced
    if (wallet.coin_balance !== profile.coin_balance) {
      // Sync wallet balance with profile balance
      const { error: syncError } = await supabaseServer
        .from('wallets')
        .update({ coin_balance: profile.coin_balance || 0 })
        .eq('user_id', user_id);

      if (syncError) {
        console.error('Error syncing wallet:', syncError);
        return res.status(500).json({ error: 'Failed to sync wallet' });
      }

      return res.status(200).json({
        message: 'Wallet synced successfully',
        profile_balance: profile.coin_balance,
        old_wallet_balance: wallet.coin_balance,
        new_wallet_balance: profile.coin_balance,
        wallet_synced: true
      });
    }

    return res.status(200).json({
      message: 'Wallet is already in sync',
      profile_balance: profile.coin_balance,
      wallet_balance: wallet.coin_balance,
      wallet_synced: false
    });

  } catch (error) {
    console.error('Error in fix-wallet:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
