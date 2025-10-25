/**
 * Admin API endpoint for managing abuse flags
 * GET: List abuse flags with filters
 * POST (on specific flag): Bulk revoke likes
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type {
  AdminGetAbuseFlagsResponse,
  AdminBulkRevokeLikesResponse,
  AbuseSeverity,
  AbuseFlagType,
} from '../../../../types/rate-my-fit';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AdminGetAbuseFlagsResponse | AdminBulkRevokeLikesResponse | { error: string }>
) {
  if (req.method === 'GET') {
    return handleGetFlags(req, res);
  } else if (req.method === 'POST') {
    return handleBulkRevoke(req, res);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// ============================================================================
// GET: List Abuse Flags
// ============================================================================

async function handleGetFlags(
  req: NextApiRequest,
  res: NextApiResponse<AdminGetAbuseFlagsResponse | { error: string }>
) {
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

    const {
      resolved,
      severity,
      flag_type,
      page = '1',
      limit = '50',
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const offset = (pageNum - 1) * limitNum;

    // Build query
    let query = supabase
      .from('fit_abuse_flags')
      .select(`
        *,
        like:like_id (
          id,
          entry_id,
          user_id,
          created_at
        ),
        entry:entry_id (
          id,
          image_url_thumb,
          month_key
        )
      `, { count: 'exact' });

    if (resolved !== undefined) {
      query = query.eq('resolved', resolved === 'true');
    }

    if (severity) {
      query = query.eq('severity', severity as AbuseSeverity);
    }

    if (flag_type) {
      query = query.eq('flag_type', flag_type as AbuseFlagType);
    }

    query = query
      .order('severity', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limitNum - 1);

    const { data: flags, error, count } = await query;

    if (error) {
      console.error('Failed to fetch abuse flags:', error);
      return res.status(500).json({ error: 'Failed to fetch abuse flags' });
    }

    const totalPages = Math.ceil((count || 0) / limitNum);

    return res.status(200).json({
      success: true,
      flags: flags as any || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        total_pages: totalPages,
      },
    });
  } catch (error) {
    console.error('GET abuse flags error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ============================================================================
// POST: Bulk Revoke Likes
// ============================================================================

async function handleBulkRevoke(
  req: NextApiRequest,
  res: NextApiResponse<AdminBulkRevokeLikesResponse | { error: string }>
) {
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

    const {
      like_ids,
      entry_id,
      user_id,
      ip_hash,
      device_hash,
      reason,
    } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'Reason is required' });
    }

    // Build revocation query
    let query = supabase
      .from('fit_likes')
      .update({
        revoked: true,
        revoked_at: new Date().toISOString(),
        revoked_by: user.id,
        revoke_reason: reason,
      })
      .eq('revoked', false);

    if (like_ids && like_ids.length > 0) {
      query = query.in('id', like_ids);
    } else if (entry_id) {
      query = query.eq('entry_id', entry_id);
    } else if (user_id) {
      query = query.eq('user_id', user_id);
    } else if (ip_hash) {
      query = query.eq('ip_hash', ip_hash);
    } else if (device_hash) {
      query = query.eq('device_hash', device_hash);
    } else {
      return res.status(400).json({ 
        error: 'Must provide at least one filter: like_ids, entry_id, user_id, ip_hash, or device_hash' 
      });
    }

    const { data: revokedLikes, error: revokeError } = await query.select('id, entry_id');

    if (revokeError) {
      console.error('Failed to revoke likes:', revokeError);
      return res.status(500).json({ error: 'Failed to revoke likes' });
    }

    const revokedCount = revokedLikes?.length || 0;

    // Recalculate like counts for affected entries
    const affectedEntryIds = Array.from(new Set(revokedLikes?.map(l => l.entry_id) || []));
    
    for (const entryId of affectedEntryIds) {
      await supabase.rpc('recalculate_fit_entry_likes', { p_entry_id: entryId });
    }

    return res.status(200).json({
      success: true,
      revoked_count: revokedCount,
      message: `Successfully revoked ${revokedCount} like(s)`,
    });
  } catch (error) {
    console.error('POST bulk revoke error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

