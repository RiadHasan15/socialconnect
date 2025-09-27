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

  const { month } = req.query as { month?: string }; // yyyy-mm
  if (!month) {
    res.status(400).end('month (yyyy-mm) is required');
    return;
  }
  const start = `${month}-01T00:00:00Z`;
  const end = new Date(new Date(start).getUTCFullYear(), new Date(start).getUTCMonth() + 1, 0);
  const endIso = new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59)).toISOString();

  const { data, error } = await supabaseServer
    .from('ledger_entries')
    .select('creator_id, type, amount, currency, created_at')
    .gte('created_at', start)
    .lte('created_at', endIso);
  if (error) {
    res.status(400).end(error.message);
    return;
  }

  const byCreator: Record<string, { gross: number; refunds: number; net: number; currency: string }> = {};
  for (const r of data || []) {
    const creatorId = r.creator_id || 'platform';
    const currency = r.currency || 'GBP';
    if (!byCreator[creatorId]) byCreator[creatorId] = { gross: 0, refunds: 0, net: 0, currency };
    if (r.type === 'payment_in') byCreator[creatorId].gross += r.amount || 0;
    if (r.type === 'refund') byCreator[creatorId].refunds += Math.abs(r.amount || 0);
  }
  for (const k of Object.keys(byCreator)) {
    const b = byCreator[k];
    b.net = b.gross - b.refunds;
  }

  const headers = ['Creator ID','Gross','Refunds','Net','Currency','Month'];
  const rows = Object.entries(byCreator).map(([creator, v]) => [
    creator,
    (v.gross / 100).toFixed(2),
    (v.refunds / 100).toFixed(2),
    (v.net / 100).toFixed(2),
    v.currency,
    month,
  ]);

  const csv = [headers, ...rows].map(r => r.map(f => `"${String(f).replace(/"/g, '""')}"`).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="earnings-${month}.csv"`);
  res.status(200).send(csv);
});


