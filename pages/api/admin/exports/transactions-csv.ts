import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default requireAdmin(async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { 
      start_date, 
      end_date, 
      type,
      source,
      user_id,
      creator_id 
    } = req.query as {
      start_date?: string;
      end_date?: string;
      type?: string;
      source?: string;
      user_id?: string;
      creator_id?: string;
    };

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Database not configured' });
    }

    // Build query for all transactions
    let query = supabaseServer
      .from('ledger_entries')
      .select(`
        id,
        user_id,
        creator_id,
        type,
        source,
        external_id,
        amount,
        currency,
        created_at,
        metadata
      `)
      .order('created_at', { ascending: false });

    if (start_date) query = query.gte('created_at', start_date);
    if (end_date) query = query.lte('created_at', end_date);
    if (type) query = query.eq('type', type);
    if (source) query = query.eq('source', source);
    if (user_id) query = query.eq('user_id', user_id);
    if (creator_id) query = query.eq('creator_id', creator_id);

    const { data: transactions, error } = await query;

    if (error) throw error;

    // Generate CSV content
    const csvHeaders = [
      'Transaction ID',
      'Date',
      'Type',
      'Source',
      'External ID',
      'User ID',
      'Creator ID',
      'Amount (Minor)',
      'Currency',
      'Amount (Formatted)',
      'Metadata'
    ];

    const csvRows = transactions?.map(entry => [
      entry.id,
      new Date(entry.created_at).toISOString(),
      entry.type,
      entry.source,
      entry.external_id || '',
      entry.user_id || '',
      entry.creator_id || '',
      entry.amount.toString(),
      entry.currency,
      `${entry.currency === 'GBP' ? '£' : entry.currency === 'USD' ? '$' : '€'}${(Math.abs(entry.amount) / 100).toFixed(2)}`,
      JSON.stringify(entry.metadata || {})
    ]) || [];

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    // Set headers for CSV download
    const filters = [type, source, user_id, creator_id].filter(Boolean).join('-');
    const filename = `transactions-${start_date || 'all'}-to-${end_date || 'now'}${filters ? '-' + filters : ''}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(csvContent);

  } catch (error) {
    console.error('Error generating transactions CSV:', error);
    return res.status(500).json({ 
      error: 'Failed to generate transactions CSV',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});
