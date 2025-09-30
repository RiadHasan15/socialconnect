import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';
import { requireAdmin } from '../../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withValidation, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../../helpers/apiUtils';
import { z } from 'zod';

const schema = z.object({
  user_id: z.string().uuid(),
  currency_type: z.enum(['coins', 'rubies']),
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
    
    const { user_id, currency_type, action, amount, reason } = validation.data;

    console.log('💰 Admin currency management:', {
      user_id,
      currency_type,
      action,
      amount,
      reason,
      admin_id: 'system'
    });

    // Get current user balance
    const { data: currentUser, error: userError } = await supabase
      .from('profiles')
      .select('id, username, coin_balance, ruby_balance')
      .eq('id', user_id)
      .single();

    if (userError || !currentUser) {
      console.error('❌ Error fetching user:', userError);
      res.status(404).json({ error: 'User not found' });
      return;
    }

    console.log('📊 Current user balance:', {
      coins: currentUser.coin_balance,
      rubies: currentUser.ruby_balance
    });

    // Calculate new balance
    const currentBalance = currency_type === 'coins' ? currentUser.coin_balance : currentUser.ruby_balance;
    let newBalance: number;

    if (action === 'add') {
      newBalance = currentBalance + amount;
    } else {
      newBalance = Math.max(0, currentBalance - amount); // Prevent negative balances
    }

    console.log('🔄 Balance change:', {
      currency_type,
      action,
      amount,
      currentBalance,
      newBalance
    });

    // Update user balance
    const updateField = currency_type === 'coins' ? 'coin_balance' : 'ruby_balance';
    const { data: updatedUser, error: updateError } = await supabase
      .from('profiles')
      .update({ [updateField]: newBalance })
      .eq('id', user_id)
      .select('coin_balance, ruby_balance')
      .single();

    if (updateError) {
      console.error('❌ Error updating balance:', updateError);
      res.status(500).json({ error: 'Failed to update balance' });
      return;
    }

    // Log the transaction for audit purposes
    const { error: logError } = await supabase
      .from('admin_actions')
      .insert({
        admin_id: 'system', // TODO: Get actual admin ID
        action: `${action}_${currency_type}`,
        target_type: 'user',
        target_id: user_id,
        details: {
          currency_type,
          amount,
          previous_balance: currentBalance,
          new_balance: newBalance,
          reason
        }
      });

    if (logError) {
      console.error('⚠️ Failed to log admin action:', logError);
      // Don't fail the request if logging fails
    }

    console.log('✅ Currency management successful:', {
      currency_type,
      newBalance,
      user_id
    });

    res.status(200).json({
      success: true,
      newCoinBalance: updatedUser.coin_balance,
      newRubyBalance: updatedUser.ruby_balance,
      message: `Successfully ${action === 'add' ? 'added' : 'deducted'} ${amount} ${currency_type}`
    });

  } catch (error) {
    console.error('💥 Currency management error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};