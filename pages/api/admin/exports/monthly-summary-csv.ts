import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default requireAdmin(async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { year, month } = req.query as {
      year?: string;
      month?: string;
    };

    const currentYear = year || new Date().getFullYear().toString();
    const currentMonth = month || (new Date().getMonth() + 1).toString().padStart(2, '0');

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Database not configured' });
    }

    // Calculate date range for the month
    const startDate = `${currentYear}-${currentMonth}-01`;
    const endDate = `${currentYear}-${currentMonth}-${new Date(parseInt(currentYear), parseInt(currentMonth), 0).getDate()}`;

    // Get summary data by type and source
    const { data: summaryData, error } = await supabaseServer
      .from('ledger_entries')
      .select('type, source, amount, currency')
      .gte('created_at', startDate)
      .lt('created_at', `${currentYear}-${(parseInt(currentMonth) + 1).toString().padStart(2, '0')}-01`)
      .order('type');

    if (error) throw error;

    // Aggregate data by type, source, and currency
    const aggregated = summaryData?.reduce((acc: any, entry) => {
      const key = `${entry.type}-${entry.source}-${entry.currency}`;
      if (!acc[key]) {
        acc[key] = {
          type: entry.type,
          source: entry.source,
          currency: entry.currency,
          count: 0,
          total_amount: 0,
        };
      }
      acc[key].count += 1;
      acc[key].total_amount += entry.amount;
      return acc;
    }, {}) || {};

    // Get creator earnings summary
    const { data: creatorEarnings, error: creatorError } = await supabaseServer
      .from('ledger_entries')
      .select(`
        creator_id,
        amount,
        currency,
        profiles!creator_id (username, display_name)
      `)
      .eq('type', 'payment_in')
      .not('creator_id', 'is', null)
      .gte('created_at', startDate)
      .lt('created_at', `${currentYear}-${(parseInt(currentMonth) + 1).toString().padStart(2, '0')}-01`);

    if (creatorError) throw creatorError;

    const creatorSummary = creatorEarnings?.reduce((acc: any, entry) => {
      const key = `${entry.creator_id}-${entry.currency}`;
      if (!acc[key]) {
        acc[key] = {
          creator_id: entry.creator_id,
          username: entry.profiles?.username || 'Unknown',
          display_name: entry.profiles?.display_name || 'Unknown',
          currency: entry.currency,
          total_earnings: 0,
          transaction_count: 0,
        };
      }
      acc[key].total_earnings += entry.amount;
      acc[key].transaction_count += 1;
      return acc;
    }, {}) || {};

    // Generate CSV content
    const csvHeaders = [
      'Report Type',
      'Category',
      'Source',
      'Currency',
      'Transaction Count',
      'Total Amount (Minor)',
      'Total Amount (Formatted)',
      'Creator ID',
      'Creator Username',
      'Creator Display Name'
    ];

    const csvRows: string[][] = [];

    // Add summary rows
    Object.values(aggregated).forEach((item: any) => {
      csvRows.push([
        'Transaction Summary',
        item.type,
        item.source,
        item.currency,
        item.count.toString(),
        item.total_amount.toString(),
        `${item.currency === 'GBP' ? '£' : item.currency === 'USD' ? '$' : '€'}${(Math.abs(item.total_amount) / 100).toFixed(2)}`,
        '', '', ''
      ]);
    });

    // Add creator earnings rows
    Object.values(creatorSummary).forEach((creator: any) => {
      csvRows.push([
        'Creator Earnings',
        'payment_in',
        'various',
        creator.currency,
        creator.transaction_count.toString(),
        creator.total_earnings.toString(),
        `${creator.currency === 'GBP' ? '£' : creator.currency === 'USD' ? '$' : '€'}${(creator.total_earnings / 100).toFixed(2)}`,
        creator.creator_id,
        creator.username,
        creator.display_name
      ]);
    });

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    // Set headers for CSV download
    const filename = `monthly-summary-${currentYear}-${currentMonth}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(csvContent);

  } catch (error) {
    console.error('Error generating monthly summary CSV:', error);
    return res.status(500).json({ 
      error: 'Failed to generate monthly summary CSV',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});
