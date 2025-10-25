/**
 * API endpoint for liking/unliking Rate My Fit entries
 * POST: Add a like
 * DELETE: Remove a like
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type {
  LikeFitEntryResponse,
  UnlikeFitEntryResponse,
  AbuseDetectionResult,
} from '../../../../../types/rate-my-fit';
import {
  extractIpAddress,
  hashIpAddress,
  hashDeviceFingerprint,
  checkLikeRateLimits,
  detectAbusePatterns,
  createAbuseFlags,
} from '../../../../../helpers/rateMyFitAntiAbuse';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LikeFitEntryResponse | UnlikeFitEntryResponse | { error: string }>
) {
  const { id: entryId } = req.query;

  if (typeof entryId !== 'string') {
    return res.status(400).json({ error: 'Invalid entry ID' });
  }

  if (req.method === 'POST') {
    return handleLike(req, res, entryId);
  } else if (req.method === 'DELETE') {
    return handleUnlike(req, res, entryId);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// ============================================================================
// POST: Add Like
// ============================================================================

async function handleLike(
  req: NextApiRequest,
  res: NextApiResponse<LikeFitEntryResponse | { error: string }>,
  entryId: string
) {
  try {
    // Authenticate user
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

    // Get entry
    const { data: entry, error: entryError } = await supabase
      .from('fit_entries')
      .select('id, status, user_id, like_count')
      .eq('id', entryId)
      .single();

    if (entryError || !entry) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    // Check if entry is approved
    if (entry.status !== 'approved') {
      return res.status(403).json({ error: 'Entry is not approved' });
    }

    // Users cannot like their own entries
    if (entry.user_id === user.id) {
      return res.status(403).json({ error: 'Cannot like your own entry' });
    }

    // Check if already liked
    const { data: existingLike } = await supabase
      .from('fit_likes')
      .select('id')
      .eq('entry_id', entryId)
      .eq('user_id', user.id)
      .eq('revoked', false)
      .single();

    if (existingLike) {
      return res.status(400).json({ error: 'Already liked this entry' });
    }

    // Get IP and device fingerprint
    const ipAddress = extractIpAddress(req);
    const ipHash = hashIpAddress(ipAddress);
    const deviceFingerprint = req.body?.device_fingerprint;
    const deviceHash = deviceFingerprint ? hashDeviceFingerprint(deviceFingerprint) : null;
    const userAgent = req.headers['user-agent'] || null;

    // Get settings
    const { data: settingsRows } = await supabase
      .from('fit_settings')
      .select('key, value')
      .in('key', [
        'rate_limit_likes_per_minute',
        'rate_limit_likes_per_day_user',
        'rate_limit_likes_per_day_ip',
        'rate_limit_likes_per_day_device',
        'abuse_detection_enabled',
      ]);

    const settings: Record<string, any> = {};
    settingsRows?.forEach(row => {
      settings[row.key] = typeof row.value === 'string' ? parseInt(row.value, 10) : row.value;
    });

    // Check rate limits
    const rateLimitCheck = await checkLikeRateLimits(
      supabaseUrl,
      supabaseServiceKey,
      user.id,
      ipHash,
      deviceHash,
      {
        rate_limit_likes_per_minute: settings.rate_limit_likes_per_minute || 10,
        rate_limit_likes_per_day_user: settings.rate_limit_likes_per_day_user || 50,
        rate_limit_likes_per_day_ip: settings.rate_limit_likes_per_day_ip || 200,
        rate_limit_likes_per_day_device: settings.rate_limit_likes_per_day_device || 150,
      }
    );

    if (!rateLimitCheck.allowed) {
      return res.status(429).json({ 
        error: rateLimitCheck.reason || 'Rate limit exceeded',
      });
    }

    // Detect abuse patterns
    let abuseDetection: AbuseDetectionResult = { suspicious: false, flags: [], severity: 'low' as const, details: {} };
    
    if (settings.abuse_detection_enabled !== false) {
      abuseDetection = await detectAbusePatterns(
        supabaseUrl,
        supabaseServiceKey,
        entryId,
        user.id,
        ipHash,
        deviceHash,
        userAgent
      );
    }

    // Create like
    const { data: like, error: likeError } = await supabase
      .from('fit_likes')
      .insert({
        entry_id: entryId,
        user_id: user.id,
        ip_hash: ipHash,
        device_hash: deviceHash,
        user_agent: userAgent,
        suspicious: abuseDetection.suspicious,
        suspicion_reason: abuseDetection.suspicious ? abuseDetection.details : null,
      })
      .select()
      .single();

    if (likeError) {
      console.error('Failed to create like:', likeError);
      return res.status(500).json({ error: 'Failed to create like' });
    }

    // Create abuse flags if suspicious
    if (abuseDetection.suspicious) {
      await createAbuseFlags(
        supabaseUrl,
        supabaseServiceKey,
        like.id,
        entryId,
        user.id,
        abuseDetection
      );
    }

    // Increment like count
    const { data: updatedEntry, error: updateError } = await supabase
      .from('fit_entries')
      .update({ like_count: entry.like_count + 1 })
      .eq('id', entryId)
      .select('id, like_count')
      .single();

    if (updateError) {
      console.error('Failed to update like count:', updateError);
    }

    return res.status(201).json({
      success: true,
      like,
      entry: {
        id: entryId,
        like_count: updatedEntry?.like_count || entry.like_count + 1,
      },
      message: 'Like added successfully',
    });
  } catch (error) {
    console.error('POST like error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ============================================================================
// DELETE: Remove Like
// ============================================================================

async function handleUnlike(
  req: NextApiRequest,
  res: NextApiResponse<UnlikeFitEntryResponse | { error: string }>,
  entryId: string
) {
  try {
    // Authenticate user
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

    // Get existing like
    const { data: like, error: likeError } = await supabase
      .from('fit_likes')
      .select('id')
      .eq('entry_id', entryId)
      .eq('user_id', user.id)
      .eq('revoked', false)
      .single();

    if (likeError || !like) {
      return res.status(404).json({ error: 'Like not found' });
    }

    // Mark like as revoked (soft delete)
    const { error: revokeError } = await supabase
      .from('fit_likes')
      .update({
        revoked: true,
        revoked_at: new Date().toISOString(),
        revoked_by: user.id,
        revoke_reason: 'user_unlike',
      })
      .eq('id', like.id);

    if (revokeError) {
      console.error('Failed to revoke like:', revokeError);
      return res.status(500).json({ error: 'Failed to remove like' });
    }

    // Decrement like count
    const { data: entry } = await supabase
      .from('fit_entries')
      .select('like_count')
      .eq('id', entryId)
      .single();

    if (entry && entry.like_count > 0) {
      await supabase
        .from('fit_entries')
        .update({ like_count: entry.like_count - 1 })
        .eq('id', entryId);
    }

    return res.status(200).json({
      success: true,
      message: 'Like removed successfully',
    });
  } catch (error) {
    console.error('DELETE like error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

