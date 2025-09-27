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

    // Get all tip notifications for this user
    const { data: notifications, error: notifError } = await supabaseServer
      .from('notifications')
      .select('content, created_at, metadata')
      .eq('user_id', user_id)
      .eq('type', 'tip')
      .order('created_at', { ascending: false });

    if (notifError) {
      console.error('Error fetching notifications:', notifError);
      return res.status(500).json({ error: 'Failed to fetch notifications' });
    }

    // Calculate total coins received from notifications
    let totalCoins = 0;
    const tipBreakdown: Array<{coins: number, content: any, created_at: any}> = [];
    
    for (const notification of notifications || []) {
      // Extract amount from content (e.g., "Mriamfamous tipped you $25" or "Mriamfamous tipped you £0.24")
      const dollarMatch = notification.content.match(/\$(\d+)/);
      const poundMatch = notification.content.match(/£(\d+\.?\d*)/);
      
      if (dollarMatch) {
        const coins = parseInt(dollarMatch[1]);
        totalCoins += coins;
        tipBreakdown.push({
          coins,
          content: notification.content,
          created_at: notification.created_at
        });
      } else if (poundMatch) {
        // Convert GBP back to coins (£0.24 = 25 coins approx)
        const gbp = parseFloat(poundMatch[1]);
        const coins = Math.round(gbp / 0.0095);
        totalCoins += coins;
        tipBreakdown.push({
          coins,
          content: notification.content,
          created_at: notification.created_at
        });
      }
    }

    // Convert total coins to pence for creator_balances
    const totalPence = Math.round(totalCoins * 0.95);

    // Get current creator balance
    const { data: currentBalance, error: balanceError } = await supabaseServer
      .from('creator_balances')
      .select('available_amount, total_earned')
      .eq('creator_id', user_id)
      .single();

    // Update creator balance with calculated amount
    const { data: updatedBalance, error: updateError } = await supabaseServer
      .from('creator_balances')
      .upsert({
        creator_id: user_id,
        available_amount: totalPence,
        currency: 'GBP',
        total_earned: totalPence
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
      calculation: {
        total_tips_found: notifications?.length || 0,
        total_coins_received: totalCoins,
        total_pence_calculated: totalPence,
        total_gbp_display: (totalPence / 100).toFixed(2)
      },
      balance_update: {
        previous_available: currentBalance?.available_amount || 0,
        new_available: updatedBalance.available_amount,
        previous_gbp: ((currentBalance?.available_amount || 0) / 100).toFixed(2),
        new_gbp: (updatedBalance.available_amount / 100).toFixed(2)
      },
      tip_breakdown: tipBreakdown
    };

    return res.status(200).json(result);

  } catch (error) {
    console.error('Error in calculate-creator-balance:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
