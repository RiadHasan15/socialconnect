import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin, AuthenticatedUser } from '../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withValidation, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../helpers/apiUtils';
import { z } from 'zod';
import { supabaseServer } from '../../helpers/supabaseServer';
import { insertLedgerEntry } from '../../helpers/payments/ledger';

const schema = z.object({
  creator_id: z.string().uuid(),
  amount_minor: z.number().int().positive(),
  currency: z.string().min(3).max(6).default('GBP'),
  paypal_txn_id: z.string().optional(),
  notes: z.string().max(500).optional(),
  status: z.enum(['scheduled','paid','failed','adjusted']).default('paid'),
  method: z.string().default('paypal_manual')
});

export default withRateLimit({ windowMs: 60_000, max: 30 })(
withIPBlocking(
withCSRFProtection(
withSessionTimeout()(
withAuditLogging(
requireAdmin(
withValidation(schema)(
withErrorHandling(async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!supabaseServer) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const { creator_id, amount_minor, currency, paypal_txn_id, notes, status, method } = (req as any).validated as z.infer<typeof schema>;

  if (!creator_id || !amount_minor || amount_minor <= 0) {
    return res.status(400).json({ error: 'creator_id and positive amount_minor required' });
  }

  try {
    // Enforce withdrawal limits using Supabase RPC
    const { data: limits, error: limitsError } = await supabaseServer
      .rpc('get_effective_withdrawal_limits', { p_user_id: creator_id });

    if (limitsError) {
      return res.status(500).json({ error: `Failed to fetch withdrawal limits: ${limitsError.message}` });
    }

    const limit = Array.isArray(limits) ? limits[0] : limits;
    if (!limit) {
      return res.status(400).json({ error: 'Withdrawal limits not available for this user' });
    }

    // Minimum withdrawal check
    if (typeof limit.min_withdrawal_minor === 'number' && amount_minor < limit.min_withdrawal_minor) {
      return res.status(400).json({
        error: `Minimum withdrawal is ${limit.min_withdrawal_minor} ${limit.currency} minor units`
      });
    }

    // Weekly/monthly remaining checks (null means unlimited)
    if (
      typeof limit.remaining_week_minor === 'number' &&
      limit.remaining_week_minor !== null &&
      amount_minor > limit.remaining_week_minor
    ) {
      // Optional: create a notification for the creator to upgrade
      await supabaseServer.from('notifications').insert({
        user_id: creator_id,
        type: 'admin',
        title: 'Withdrawal limit reached',
        content: 'You have reached your weekly withdrawal limit. Upgrade your plan to increase limits.',
        data: { scope: 'week', remaining_minor: limit.remaining_week_minor, currency: limit.currency },
      });
      return res.status(400).json({
        error: `Weekly limit exceeded. Remaining: ${limit.remaining_week_minor} minor units`
      });
    }

    if (
      typeof limit.remaining_month_minor === 'number' &&
      limit.remaining_month_minor !== null &&
      amount_minor > limit.remaining_month_minor
    ) {
      await supabaseServer.from('notifications').insert({
        user_id: creator_id,
        type: 'admin',
        title: 'Withdrawal limit reached',
        content: 'You have reached your monthly withdrawal limit. Upgrade your plan to increase limits.',
        data: { scope: 'month', remaining_minor: limit.remaining_month_minor, currency: limit.currency },
      });
      return res.status(400).json({
        error: `Monthly limit exceeded. Remaining: ${limit.remaining_month_minor} minor units`
      });
    }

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
})))))));
