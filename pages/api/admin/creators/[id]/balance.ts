import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../../helpers/supabaseServer';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!supabaseServer) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const { id: creatorId } = req.query as { id: string };
  if (!creatorId) {
    return res.status(400).json({ error: 'Creator ID required' });
  }

  try {
    // Get creator balance
    const { data: balance, error: balanceError } = await supabaseServer
      .from('creator_balances')
      .select('*')
      .eq('creator_id', creatorId)
      .single();

    if (balanceError && balanceError.code !== 'PGRST116') {
      throw balanceError;
    }

    // Get creator profile info
    const { data: profile, error: profileError } = await supabaseServer
      .from('profiles')
      .select('id, username, display_name, plan')
      .eq('id', creatorId)
      .single();

    if (profileError) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    // Get recent ledger entries for this creator
    const { data: recentEntries, error: entriesError } = await supabaseServer
      .from('ledger_entries')
      .select('*')
      .eq('creator_id', creatorId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (entriesError) throw entriesError;

    // Get payout history
    const { data: payouts, error: payoutsError } = await supabaseServer
      .from('payouts')
      .select('*')
      .eq('creator_id', creatorId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (payoutsError) throw payoutsError;

    return res.status(200).json({
      creator: profile,
      balance: balance ? {
        available_amount: balance.available_amount,
        on_hold_amount: balance.on_hold_amount,
        currency: balance.currency,
        updated_at: balance.updated_at,
      } : {
        available_amount: 0,
        on_hold_amount: 0,
        currency: 'GBP',
        updated_at: new Date().toISOString(),
      },
      recent_entries: recentEntries || [],
      recent_payouts: payouts || [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});
