/**
 * Admin API endpoint for finalizing Rate My Fit monthly leaderboard
 * POST: Finalize a month (create immutable snapshot)
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type { AdminFinalizeResponse } from '../../../../types/rate-my-fit';
import { validateMonthKey, canFinalizeMonth } from '../../../../helpers/rateMyFitValidation';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AdminFinalizeResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Authenticate admin
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if user is admin (via user metadata)
    const isAdmin = user.user_metadata?.is_admin === true || 
                    user.app_metadata?.is_admin === true ||
                    user.email === 'innocentcity@gmail.com'; // Fallback admin email

    if (!isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { month_key, notes } = req.body;

    // Validate month key
    if (!month_key || !validateMonthKey(month_key)) {
      return res.status(400).json({ error: 'Invalid month key format (must be YYYY-MM)' });
    }

    // Check if month can be finalized
    if (!canFinalizeMonth(month_key)) {
      return res.status(400).json({ error: 'Cannot finalize current month until it ends' });
    }

    // Check if already finalized
    const { data: existingSnapshot } = await supabase
      .from('fit_leaderboard_snapshots')
      .select('id')
      .eq('month_key', month_key)
      .single();

    if (existingSnapshot) {
      return res.status(400).json({ error: 'This month has already been finalized' });
    }

    // Fetch final leaderboard
    const { data: entries, error: entriesError } = await supabase
      .from('fit_entries')
      .select(`
        *,
        user:user_id (
          id,
          username,
          display_name,
          avatar_url,
          is_verified
        )
      `)
      .eq('month_key', month_key)
      .eq('status', 'approved')
      .order('like_count', { ascending: false })
      .order('created_at', { ascending: true }); // Tie-breaker

    if (entriesError) {
      console.error('Failed to fetch entries:', entriesError);
      return res.status(500).json({ error: 'Failed to fetch entries' });
    }

    if (!entries || entries.length === 0) {
      return res.status(400).json({ error: 'No approved entries found for this month' });
    }

    // Format as leaderboard
    const leaderboardData = {
      month_key,
      entries: entries.map((entry, index) => ({
        rank: index + 1,
        entry,
        like_count: entry.like_count,
      })),
      total_entries: entries.length,
      generated_at: new Date().toISOString(),
    };

    // Create snapshot
    const { data: snapshot, error: snapshotError } = await supabase
      .from('fit_leaderboard_snapshots')
      .insert({
        month_key,
        data_json: leaderboardData,
        finalized_by: user.id,
        notes: notes || null,
      })
      .select()
      .single();

    if (snapshotError) {
      console.error('Failed to create snapshot:', snapshotError);
      return res.status(500).json({ error: 'Failed to create snapshot' });
    }

    // Winner is the first entry
    const winner = entries[0];

    // TODO: Send notifications to winner and runners-up

    return res.status(201).json({
      success: true,
      snapshot,
      winner: winner as any,
      message: `Month ${month_key} has been finalized. Winner: ${winner.user?.username}`,
    });
  } catch (error) {
    console.error('POST finalize error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

