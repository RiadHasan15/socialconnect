import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default requireAdmin(async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { start_date, end_date, creator_id } = req.query as {
      start_date?: string;
      end_date?: string;
      creator_id?: string;
    };

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Database not configured' });
    }

    // Build query for earnings data
    let query = supabaseServer
      .from('ledger_entries')
      .select(`
        id,
        creator_id,
        user_id,
        type,
        source,
        external_id,
        amount,
        currency,
        created_at,
        metadata,
        profiles!creator_id (username, display_name)
      `)
      .in('type', ['payment_in', 'commission'])
      .not('creator_id', 'is', null)
      .order('created_at', { ascending: false });

    if (start_date) query = query.gte('created_at', start_date);
    if (end_date) query = query.lte('created_at', end_date);
    if (creator_id) query = query.eq('creator_id', creator_id);

    const { data: earnings, error } = await query;

    if (error) throw error;

    // Generate CSV content
    const csvHeaders = [
      'Date',
      'Creator ID', 
      'Creator Username',
      'Creator Display Name',
      'Transaction Type',
      'Source',
      'External ID',
      'Amount (Minor)',
      'Currency',
      'Amount (Formatted)',
      'User ID',
      'Metadata'
    ];

    const csvRows = earnings?.map(entry => [
      new Date(entry.created_at).toISOString().split('T')[0],
      entry.creator_id,
      entry.profiles?.username || '',
      entry.profiles?.display_name || '',
      entry.type,
      entry.source,
      entry.external_id || '',
      entry.amount.toString(),
      entry.currency,
      `${entry.currency === 'GBP' ? '£' : entry.currency === 'USD' ? '$' : '€'}${(entry.amount / 100).toFixed(2)}`,
      entry.user_id || '',
      JSON.stringify(entry.metadata || {})
    ]) || [];

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    // Set headers for CSV download
    const filename = `earnings-${start_date || 'all'}-to-${end_date || 'now'}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(csvContent);

  } catch (error) {
    console.error('Error generating earnings CSV:', error);
    return res.status(500).json({ 
      error: 'Failed to generate earnings CSV',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});
