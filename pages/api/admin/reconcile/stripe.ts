import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';
import Stripe from 'stripe';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { start, end } = req.query as { start?: string; end?: string };
  if (!start || !end) return res.status(400).json({ error: 'start and end are required (ISO dates)' });

  if (!supabaseServer) return res.status(500).json({ error: 'Server not configured' });

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
  if (!stripeSecretKey) return res.status(500).json({ error: 'Stripe not configured' });

  const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' });

  // Sum ledger payment_in and refunds for stripe in date window
  const { data: ledgerIn, error: ledgerInErr } = await supabaseServer
    .from('ledger_entries')
    .select('amount')
    .eq('source', 'stripe')
    .eq('type', 'payment_in')
    .gte('created_at', start)
    .lte('created_at', end);
  if (ledgerInErr) return res.status(400).json({ error: ledgerInErr.message });

  const { data: ledgerRefunds, error: ledgerRefErr } = await supabaseServer
    .from('ledger_entries')
    .select('amount')
    .eq('source', 'stripe')
    .eq('type', 'refund')
    .gte('created_at', start)
    .lte('created_at', end);
  if (ledgerRefErr) return res.status(400).json({ error: ledgerRefErr.message });

  const ledgerInTotal = (ledgerIn || []).reduce((sum, r: any) => sum + (r.amount || 0), 0);
  const ledgerRefundTotal = (ledgerRefunds || []).reduce((sum, r: any) => sum + (r.amount || 0), 0);

  // Fetch Stripe charges within date window
  const charges = await stripe.charges.list({
    created: { gte: Math.floor(new Date(start).getTime() / 1000), lte: Math.floor(new Date(end).getTime() / 1000) },
    limit: 100,
  });
  const stripeChargeTotal = charges.data
    .filter((c) => c.paid && !c.refunded)
    .reduce((sum, c) => sum + (c.amount_captured ?? c.amount ?? 0), 0);

  // Fetch Stripe refunds within date window
  const refunds = await stripe.refunds.list({
    created: { gte: Math.floor(new Date(start).getTime() / 1000), lte: Math.floor(new Date(end).getTime() / 1000) },
    limit: 100,
  });
  const stripeRefundTotal = refunds.data.reduce((sum, r) => sum + (r.amount ?? 0), 0);

  const mismatchCharges = stripeChargeTotal - ledgerInTotal;
  const mismatchRefunds = stripeRefundTotal - Math.abs(ledgerRefundTotal);

  return res.status(200).json({
    window: { start, end },
    ledger: { payment_in: ledgerInTotal, refunds: ledgerRefundTotal },
    stripe: { charges: stripeChargeTotal, refunds: stripeRefundTotal },
    mismatches: { charges: mismatchCharges, refunds: mismatchRefunds },
  });
});


