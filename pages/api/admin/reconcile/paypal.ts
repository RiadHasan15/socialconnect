import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';
import { createPayPalOrder as _unused } from '../../../../helpers/payments/paypal';

const PAYPAL_API_BASE = process.env.PAYPAL_API_BASE || 'https://api-m.paypal.com';

async function getAccessToken(): Promise<string> {
  const id = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_SECRET;
  if (!id || !secret) throw new Error('PayPal not configured');
  const auth = Buffer.from(`${id}:${secret}`).toString('base64');
  const resp = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!resp.ok) throw new Error('PayPal auth failed');
  const json = (await resp.json()) as { access_token: string };
  return json.access_token;
}

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { start, end } = req.query as { start?: string; end?: string };
  if (!start || !end) return res.status(400).json({ error: 'start and end are required (ISO dates)' });

  if (!supabaseServer) return res.status(500).json({ error: 'Server not configured' });

  // Sum ledger amounts
  const { data: ledgerIn, error: ledgerInErr } = await supabaseServer
    .from('ledger_entries')
    .select('amount')
    .eq('source', 'paypal')
    .eq('type', 'payment_in')
    .gte('created_at', start)
    .lte('created_at', end);
  if (ledgerInErr) return res.status(400).json({ error: ledgerInErr.message });

  const { data: ledgerRefunds, error: ledgerRefErr } = await supabaseServer
    .from('ledger_entries')
    .select('amount')
    .eq('source', 'paypal')
    .eq('type', 'refund')
    .gte('created_at', start)
    .lte('created_at', end);
  if (ledgerRefErr) return res.status(400).json({ error: ledgerRefErr.message });

  const ledgerInTotal = (ledgerIn || []).reduce((sum, r: any) => sum + (r.amount || 0), 0);
  const ledgerRefundTotal = (ledgerRefunds || []).reduce((sum, r: any) => sum + (r.amount || 0), 0);

  // Fetch PayPal captures list via Reports or search captures is not public simple; as a stub, return ledger-only
  // In production, use PayPal Transaction Search API to sum captures/refunds for the window

  return res.status(200).json({
    window: { start, end },
    ledger: { payment_in: ledgerInTotal, refunds: ledgerRefundTotal },
    paypal: { captures: null, refunds: null },
    mismatches: { charges: null, refunds: null },
    note: 'Implement PayPal Transaction Search API for full reconciliation',
  });
});


