/**
 * API endpoint for Rate My Fit leaderboard
 * GET: Get leaderboard for a specific month
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type { GetLeaderboardResponse, ErrorResponse } from '../../../types/rate-my-fit';
import { getCurrentMonthKey, validateMonthKey } from '../../../helpers/rateMyFitValidation';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Cache configuration
const CACHE_TTL = 60; // 60 seconds
const cache = new Map<string, { data: any; timestamp: number }>();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GetLeaderboardResponse | ErrorResponse>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { month_key, limit = '100' } = req.query;

    const currentMonthKey = getCurrentMonthKey();
    const monthFilter = (month_key as string) || currentMonthKey;
    const limitNum = Math.min(parseInt(limit as string, 10), 100);

    // Validate month key
    if (!validateMonthKey(monthFilter)) {
      return res.status(400).json({ error: 'Invalid month key format (must be YYYY-MM)' });
    }

    // Check cache
    const cacheKey = `leaderboard:${monthFilter}:${limitNum}`;
    const cached = cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_TTL * 1000) {
      res.setHeader('X-Cache', 'HIT');
      return res.status(200).json(cached.data);
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if month is finalized
    const { data: snapshot, error: snapshotError } = await supabase
      .from('fit_leaderboard_snapshots')
      .select('data_json')
      .eq('month_key', monthFilter)
      .single();

    if (snapshotError && snapshotError.code === 'PGRST205') {
      // Table doesn't exist
      console.error('fit_leaderboard_snapshots table does not exist:', snapshotError);
      return res.status(503).json({ 
        error: 'Rate My Fit feature not configured. Please contact administrator to set up the database schema.',
        code: 'SCHEMA_MISSING'
      });
    }

    if (snapshot) {
      // Return finalized snapshot
      const response: GetLeaderboardResponse = {
        success: true,
        leaderboard: snapshot.data_json as any,
      };

      cache.set(cacheKey, { data: response, timestamp: Date.now() });
      res.setHeader('X-Cache', 'MISS');
      res.setHeader('X-Finalized', 'true');
      
      return res.status(200).json(response);
    }

    // Fetch live leaderboard
    const { data: entries, error } = await supabase
      .from('fit_entries')
      .select('*')
      .eq('month_key', monthFilter)
      .eq('status', 'approved')
      .order('like_count', { ascending: false })
      .order('created_at', { ascending: true }) // Tie-breaker: earlier entry wins
      .limit(limitNum);

    if (error) {
      if (error.code === 'PGRST205') {
        // Table doesn't exist
        console.error('fit_entries table does not exist:', error);
        return res.status(503).json({ 
          error: 'Rate My Fit feature not configured. Please contact administrator to set up the database schema.',
          code: 'SCHEMA_MISSING'
        });
      }
      console.error('Failed to fetch leaderboard:', error);
      return res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }

    // Get total count
    const { count } = await supabase
      .from('fit_entries')
      .select('*', { count: 'exact', head: true })
      .eq('month_key', monthFilter)
      .eq('status', 'approved');

    // Format as leaderboard with user data
    const leaderboardEntries = await Promise.all((entries || []).map(async (entry, index) => {
      // Fetch user data from auth.users
      const { data: userData } = await supabase.auth.admin.getUserById(entry.user_id);
      const user = userData?.user ? {
        id: userData.user.id,
        username: userData.user.user_metadata?.username || userData.user.email?.split('@')[0] || 'user',
        display_name: userData.user.user_metadata?.display_name || userData.user.user_metadata?.full_name || userData.user.email?.split('@')[0] || 'User',
        avatar_url: userData.user.user_metadata?.avatar_url || null,
        is_verified: userData.user.email_confirmed_at ? true : false
      } : null;

      return {
        rank: index + 1,
        entry: {
          ...entry,
          user: user
        } as any,
        like_count: entry.like_count,
      };
    }));

    const response: GetLeaderboardResponse = {
      success: true,
      leaderboard: {
        month_key: monthFilter,
        entries: leaderboardEntries,
        total_entries: count || 0,
        generated_at: new Date().toISOString(),
      },
    };

    // Cache the response
    cache.set(cacheKey, { data: response, timestamp: Date.now() });
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Finalized', 'false');

    return res.status(200).json(response);
  } catch (error) {
    console.error('GET leaderboard error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Clears the leaderboard cache (call this when likes are added)
 */
export function clearLeaderboardCache(monthKey?: string) {
  if (monthKey) {
    // Clear specific month
    for (const key of cache.keys()) {
      if (key.startsWith(`leaderboard:${monthKey}:`)) {
        cache.delete(key);
      }
    }
  } else {
    // Clear all
    cache.clear();
  }
}

