import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.status(405).end('Method not allowed');
    return;
  }
  if (!supabaseServer) {
    res.status(500).end('Server not configured');
    return;
  }

  const { start, end } = req.query as { start?: string; end?: string };

  let q = supabaseServer
    .from('payouts')
    .select('id, creator_id, amount, currency, method, paypal_txn_id, status, notes, created_by, created_at')
    .order('created_at', { ascending: false });
  if (start) q = q.gte('created_at', start);
  if (end) q = q.lte('created_at', end);

  const { data, error } = await q;
  if (error) {
    res.status(400).end(error.message);
    return;
  }

  const headers = ['ID','Creator ID','Amount','Currency','Method','PayPal Txn','Status','Notes','Created By','Created At'];
  const rows = (data || []).map(r => [
    r.id,
    r.creator_id,
    (r.amount / 100).toFixed(2),
    r.currency,
    r.method,
    r.paypal_txn_id || '',
    r.status,
    (r.notes || '').replace(/\n/g, ' '),
    r.created_by || '',
    new Date(r.created_at).toISOString(),
  ]);

  const csv = [headers, ...rows].map(r => r.map(f => `"${String(f).replace(/"/g, '""')}"`).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="payouts-${Date.now()}.csv"`);
  res.status(200).send(csv);
});


