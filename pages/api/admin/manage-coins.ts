import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';
import { requireAdmin } from '../../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withValidation, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../../helpers/apiUtils';
import { z } from 'zod';

const schema = z.object({
  user_id: z.string().uuid(),
  action: z.enum(['add', 'deduct']),
  amount: z.number().int().positive(),
  reason: z.string().min(3).max(200)
});

export default async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    // Validate request body
    const validation = schema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ error: 'Invalid request body' });
      return;
    }
    
    const { user_id, action, amount, reason } = validation.data;
    const coinAmount = amount;

    console.log('🪙 Admin coin management:', {
      user_id,
      action,
      amount: coinAmount,
      reason,
      admin_id: 'system'
    });

    // Get current user balance
    const { data: currentUser, error: userError } = await supabase
      .from('profiles')
      .select('id, username, coin_balance')
      .eq('id', user_id)
      .single();

    if (userError || !currentUser) {
      console.error('❌ Error fetching user:', userError);
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const currentBalance = currentUser.coin_balance || 0;
    let newBalance: number;

    if (action === 'add') {
      newBalance = currentBalance + coinAmount;
    } else {
      newBalance = Math.max(0, currentBalance - coinAmount); // Don't allow negative balance
    }

    // Update user's coin balance
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ coin_balance: newBalance })
      .eq('id', user_id);

    if (updateError) {
      console.error('❌ Error updating user balance:', updateError);
      res.status(500).json({ error: 'Failed to update user balance', details: updateError });
      return;
    }

    // Send real-time broadcast for immediate UI updates
    try {
      await supabase
        .channel('coin_updates')
        .send({
          type: 'broadcast',
          event: 'coin_balance_updated',
          payload: {
            user_id: user_id,
            new_balance: newBalance,
            action: action,
            amount: coinAmount
          }
        });
    } catch (broadcastError) {
      console.warn('⚠️ Failed to broadcast coin update:', broadcastError);
      // Don't fail the request if broadcast fails
    }

    // Update wallet if it exists
    const { error: walletUpdateError } = await supabase
      .from('wallets')
      .update({ coin_balance: newBalance })
      .eq('user_id', user_id);

    if (walletUpdateError) {
      console.warn('⚠️ Failed to update wallet balance (may not exist):', walletUpdateError);
    }

    // Log the admin action
    const { error: logError } = await supabase
      .from('admin_coin_actions')
      .insert({
        user_id: user_id,
        admin_id: 'system',
        action: action,
        amount: coinAmount,
        reason: reason,
        previous_balance: currentBalance,
        new_balance: newBalance,
        created_at: new Date().toISOString()
      });

    if (logError) {
      console.warn('⚠️ Failed to log admin action:', logError);
      // Don't fail the request if logging fails
    }

    // Create ledger entry
    const { error: ledgerError } = await supabase
      .from('ledger_entries')
      .insert({
        user_id: user_id,
        type: action === 'add' ? 'coin_credit' : 'coin_debit',
        amount: action === 'add' ? coinAmount : -coinAmount,
        description: `Admin ${action}: ${reason}`,
        metadata: {
          admin_action: true,
          admin_id: 'system',
          reason: reason
        },
        created_at: new Date().toISOString()
      });

    if (ledgerError) {
      console.warn('⚠️ Failed to create ledger entry:', ledgerError);
    }

    console.log('✅ Admin coin management successful:', {
      username: currentUser.username,
      action,
      amount: coinAmount,
      previousBalance: currentBalance,
      newBalance
    });

    res.status(200).json({
      success: true,
      message: `Successfully ${action === 'add' ? 'added' : 'deducted'} ${coinAmount} coins`,
      previousBalance: currentBalance,
      newBalance: newBalance,
      user: {
        id: currentUser.id,
        username: currentUser.username
      }
    });

  } catch (error) {
    console.error('❌ Error in manage-coins:', error);
    res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};
