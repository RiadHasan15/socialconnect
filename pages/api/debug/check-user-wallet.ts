import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, username } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Supabase server not configured' });
    }

    // Check if user exists in profiles
    const { data: profile, error: profileError } = await supabaseServer
      .from('profiles')
      .select('id, username, coin_balance')
      .eq('id', user_id)
      .single();

    if (profileError) {
      // Try by username if provided
      if (username) {
        const { data: profileByUsername, error: usernameError } = await supabaseServer
          .from('profiles')
          .select('id, username, coin_balance')
          .eq('username', username)
          .single();
        
        if (usernameError || !profileByUsername) {
          return res.status(404).json({ error: 'User not found by username either' });
        }
        
        // Use the profile found by username
        Object.assign(profile || {}, profileByUsername);
      } else {
        return res.status(404).json({ error: 'User profile not found' });
      }
    }

    if (!profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    // Check if wallet exists
    const { data: wallet, error: walletError } = await supabaseServer
      .from('wallets')
      .select('user_id, coin_balance, hold_balance')
      .eq('user_id', profile.id)
      .single();

    const result = {
      user: {
        id: profile.id,
        username: profile.username,
        profile_balance: profile.coin_balance
      },
      wallet: null as any,
      wallet_exists: false,
      needs_creation: false
    };

    if (walletError && walletError.code === 'PGRST116') {
      // Wallet doesn't exist
      result.wallet_exists = false;
      result.needs_creation = true;
      
      // Create wallet
      const { error: createError } = await supabaseServer
        .from('wallets')
        .insert({
          user_id: profile.id,
          coin_balance: profile.coin_balance || 0,
          hold_balance: 0
        });

      if (createError) {
        console.error('Error creating wallet:', createError);
        return res.status(500).json({ 
          error: 'Failed to create wallet',
          details: createError.message,
          result
        });
      }

      result.wallet = {
        user_id: profile.id,
        coin_balance: profile.coin_balance || 0,
        hold_balance: 0,
        created: true
      };

      return res.status(200).json({
        message: 'Wallet created successfully',
        ...result
      });
    } else if (walletError) {
      console.error('Error checking wallet:', walletError);
      return res.status(500).json({ error: 'Error checking wallet' });
    }

    // Wallet exists
    result.wallet_exists = true;
    result.wallet = wallet;

    return res.status(200).json({
      message: 'Wallet exists',
      ...result
    });

  } catch (error) {
    console.error('Error in check-user-wallet:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
