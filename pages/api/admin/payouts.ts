import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin, AuthenticatedUser } from '../../helpers/apiAuth';
import { supabaseServer } from '../../helpers/supabaseServer';
import { insertLedgerEntry } from '../../helpers/payments/ledger';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!supabaseServer) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const {
    creator_id,
    amount_minor,
    currency = 'GBP',
    paypal_txn_id,
    notes,
    status = 'paid',
    method = 'paypal_manual'
  } = req.body as {
    creator_id: string;
    amount_minor: number;
    currency?: string;
    paypal_txn_id?: string;
    notes?: string;
    status?: 'scheduled' | 'paid' | 'failed' | 'adjusted';
    method?: string;
  };

  if (!creator_id || !amount_minor || amount_minor <= 0) {
    return res.status(400).json({ error: 'creator_id and positive amount_minor required' });
  }

  try {
    // Check creator exists and get current balance
    const { data: balance, error: balanceError } = await supabaseServer
      .from('creator_balances')
      .select('available_amount, currency')
      .eq('creator_id', creator_id)
      .single();

    if (balanceError && balanceError.code !== 'PGRST116') {
      throw balanceError;
    }

    const currentBalance = balance?.available_amount || 0;
    if (currentBalance < amount_minor) {
      return res.status(400).json({ 
        error: `Insufficient balance. Available: ${currentBalance}, Requested: ${amount_minor}` 
      });
    }

    // Create payout record
    const { data: payout, error: payoutError } = await supabaseServer
      .from('payouts')
      .insert({
        creator_id,
        amount: amount_minor,
        currency,
        method,
        paypal_txn_id,
        status,
        notes,
        created_by: user.id,
      })
      .select()
      .single();

    if (payoutError) throw payoutError;

    // Update creator balance (decrement available amount)
    const { error: updateError } = await supabaseServer
      .from('creator_balances')
      .upsert({
        creator_id,
        available_amount: currentBalance - amount_minor,
        currency,
      });

    if (updateError) throw updateError;

    // Create ledger entry for payout record
    await insertLedgerEntry({
      creator_id,
      type: 'payout_record',
      source: 'system',
      external_id: payout.id,
      amountMinor: -amount_minor, // negative since it's money going out
      currency,
      metadata: {
        payout_id: payout.id,
        paypal_txn_id,
        admin_user_id: user.id,
        notes,
      },
    });

    return res.status(200).json({
      success: true,
      payout,
      new_balance: currentBalance - amount_minor,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});
