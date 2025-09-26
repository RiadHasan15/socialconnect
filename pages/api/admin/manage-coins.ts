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

export default withRateLimit({ windowMs: 60_000, max: 30 })(
withIPBlocking(
withCSRFProtection(
withSessionTimeout()(
withAuditLogging(
requireAdmin(
withValidation(schema)(
withErrorHandling(async (req: NextApiRequest, res: NextApiResponse, user) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, action, amount, reason } = (req as any).validated as z.infer<typeof schema>;
    const coinAmount = amount;

    console.log('🪙 Admin coin management:', {
      user_id,
      action,
      amount: coinAmount,
      reason,
      admin_id: user.id
    });

    // Get current user balance
    const { data: currentUser, error: userError } = await supabase
      .from('profiles')
      .select('id, username, coin_balance')
      .eq('id', user_id)
      .single();

    if (userError || !currentUser) {
      console.error('❌ Error fetching user:', userError);
      return res.status(404).json({ error: 'User not found' });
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
      return res.status(500).json({ error: 'Failed to update user balance', details: updateError });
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
        admin_id: user.id,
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
          admin_id: user.id,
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

    return res.status(200).json({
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
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
})))))));
