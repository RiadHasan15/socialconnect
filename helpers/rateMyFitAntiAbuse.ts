/**
 * Anti-abuse detection and prevention for Rate My Fit
 */

import crypto from 'crypto';
import type {
  AbuseDetectionResult,
  RateLimitCheckResult,
  AbuseFlagType,
  AbuseSeverity,
  RateLimitKeyType,
  RateLimitActionType,
} from '../types/rate-my-fit';
import { createClient } from '@supabase/supabase-js';

// ============================================================================
// Constants
// ============================================================================

const HMAC_SECRET = process.env.RATE_MY_FIT_HMAC_SECRET || 'change-me-in-production';

// Rate limit windows (in seconds)
const RATE_LIMIT_WINDOWS = {
  likes_per_minute_user: 60,
  likes_per_day_user: 86400,
  likes_per_day_ip: 86400,
  likes_per_day_device: 86400,
};

// Thresholds for abuse detection
const ABUSE_THRESHOLDS = {
  same_device_accounts: 5, // X accounts from same device in 24h
  velocity_spike: 10, // X likes on one entry within 2 minutes
  ip_subnet_burst: 15, // X likes from same /24 subnet within 5 minutes
  suspicious_ua_count: 3, // X identical user agents from different accounts
};

// ============================================================================
// Hashing Functions
// ============================================================================

/**
 * Creates HMAC hash of a value using a secret key
 */
export function createHmacHash(value: string): string {
  return crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(value)
    .digest('hex');
}

/**
 * Hashes an IP address
 */
export function hashIpAddress(ip: string): string {
  return createHmacHash(`ip:${ip}`);
}

/**
 * Hashes a device fingerprint
 */
export function hashDeviceFingerprint(fingerprint: string): string {
  return createHmacHash(`device:${fingerprint}`);
}

/**
 * Extracts IP subnet (/24)
 */
export function getIpSubnet(ip: string): string {
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  return ip;
}

// ============================================================================
// Rate Limiting
// ============================================================================

/**
 * Checks if an action is rate-limited
 */
export async function checkRateLimit(
  supabaseUrl: string,
  supabaseKey: string,
  keyType: RateLimitKeyType,
  keyValue: string,
  actionType: RateLimitActionType,
  limit: number,
  windowSeconds: number
): Promise<RateLimitCheckResult> {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  const windowStart = new Date(Date.now() - windowSeconds * 1000);
  
  // Check existing count in window
  const { data: existing, error } = await supabase
    .from('fit_rate_limits')
    .select('count')
    .eq('key_type', keyType)
    .eq('key_value', keyValue)
    .eq('action_type', actionType)
    .gte('window_end', new Date().toISOString())
    .single();

  if (error && error.code !== 'PGRST116') {
    // Error other than "not found"
    console.error('Rate limit check error:', error);
    return { allowed: true }; // Fail open
  }

  const currentCount = existing?.count || 0;

  if (currentCount >= limit) {
    return {
      allowed: false,
      reason: `Rate limit exceeded: ${currentCount}/${limit}`,
      current_count: currentCount,
      limit,
      retry_after: windowSeconds,
    };
  }

  // Update or insert rate limit record
  const windowEnd = new Date(Date.now() + windowSeconds * 1000);
  
  if (existing) {
    await supabase
      .from('fit_rate_limits')
      .update({ 
        count: currentCount + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('key_type', keyType)
      .eq('key_value', keyValue)
      .eq('action_type', actionType);
  } else {
    await supabase
      .from('fit_rate_limits')
      .insert({
        key_type: keyType,
        key_value: keyValue,
        action_type: actionType,
        count: 1,
        window_start: windowStart.toISOString(),
        window_end: windowEnd.toISOString(),
      });
  }

  return {
    allowed: true,
    current_count: currentCount + 1,
    limit,
  };
}

/**
 * Checks all rate limits for a like action
 */
export async function checkLikeRateLimits(
  supabaseUrl: string,
  supabaseKey: string,
  userId: string,
  ipHash: string,
  deviceHash: string | null,
  settings: {
    rate_limit_likes_per_minute: number;
    rate_limit_likes_per_day_user: number;
    rate_limit_likes_per_day_ip: number;
    rate_limit_likes_per_day_device: number;
  }
): Promise<RateLimitCheckResult> {
  // Check user per-minute limit
  const userMinuteCheck = await checkRateLimit(
    supabaseUrl,
    supabaseKey,
    'user',
    userId,
    'like',
    settings.rate_limit_likes_per_minute,
    RATE_LIMIT_WINDOWS.likes_per_minute_user
  );

  if (!userMinuteCheck.allowed) {
    return userMinuteCheck;
  }

  // Check user per-day limit
  const userDayCheck = await checkRateLimit(
    supabaseUrl,
    supabaseKey,
    'user',
    userId,
    'like',
    settings.rate_limit_likes_per_day_user,
    RATE_LIMIT_WINDOWS.likes_per_day_user
  );

  if (!userDayCheck.allowed) {
    return userDayCheck;
  }

  // Check IP per-day limit
  const ipDayCheck = await checkRateLimit(
    supabaseUrl,
    supabaseKey,
    'ip',
    ipHash,
    'like',
    settings.rate_limit_likes_per_day_ip,
    RATE_LIMIT_WINDOWS.likes_per_day_ip
  );

  if (!ipDayCheck.allowed) {
    return ipDayCheck;
  }

  // Check device per-day limit (if device hash provided)
  if (deviceHash) {
    const deviceDayCheck = await checkRateLimit(
      supabaseUrl,
      supabaseKey,
      'device',
      deviceHash,
      'like',
      settings.rate_limit_likes_per_day_device,
      RATE_LIMIT_WINDOWS.likes_per_day_device
    );

    if (!deviceDayCheck.allowed) {
      return deviceDayCheck;
    }
  }

  return { allowed: true };
}

// ============================================================================
// Abuse Detection
// ============================================================================

/**
 * Detects suspicious patterns in a like action
 */
export async function detectAbusePatterns(
  supabaseUrl: string,
  supabaseKey: string,
  entryId: string,
  userId: string,
  ipHash: string,
  deviceHash: string | null,
  userAgent: string | null
): Promise<AbuseDetectionResult> {
  const supabase = createClient(supabaseUrl, supabaseKey);
  const flags: AbuseFlagType[] = [];
  const details: Record<string, any> = {};
  let maxSeverity: AbuseSeverity = 'low';

  // Check device clustering (multiple accounts from same device)
  if (deviceHash) {
    const { data: deviceLikes } = await supabase
      .from('fit_likes')
      .select('user_id')
      .eq('device_hash', deviceHash)
      .gte('created_at', new Date(Date.now() - 86400000).toISOString())
      .neq('user_id', userId);

    const uniqueUsers = new Set(deviceLikes?.map(l => l.user_id) || []);
    
    if (uniqueUsers.size >= ABUSE_THRESHOLDS.same_device_accounts) {
      flags.push('device_cluster');
      details.device_accounts = uniqueUsers.size;
      maxSeverity = 'high';
    }
  }

  // Check velocity spike (many likes on one entry quickly)
  const twoMinutesAgo = new Date(Date.now() - 120000);
  const { data: recentLikes } = await supabase
    .from('fit_likes')
    .select('id, user_id')
    .eq('entry_id', entryId)
    .gte('created_at', twoMinutesAgo.toISOString());

  const recentUniqueUsers = new Set(recentLikes?.map(l => l.user_id) || []);
  
  if (recentUniqueUsers.size >= ABUSE_THRESHOLDS.velocity_spike) {
    flags.push('velocity_spike');
    details.velocity_count = recentUniqueUsers.size;
    maxSeverity = maxSeverity === 'high' ? 'high' : 'medium';
  }

  // Check IP clustering (likes from same subnet)
  const fiveMinutesAgo = new Date(Date.now() - 300000);
  const { data: ipLikes } = await supabase
    .from('fit_likes')
    .select('id, user_id, ip_hash')
    .eq('entry_id', entryId)
    .gte('created_at', fiveMinutesAgo.toISOString());

  // Group by IP hash to detect subnet bursts
  const ipGroups = new Map<string, number>();
  ipLikes?.forEach(like => {
    if (like.ip_hash) {
      ipGroups.set(like.ip_hash, (ipGroups.get(like.ip_hash) || 0) + 1);
    }
  });

  for (const [ip, count] of ipGroups.entries()) {
    if (count >= ABUSE_THRESHOLDS.ip_subnet_burst) {
      flags.push('ip_cluster');
      details.ip_burst_count = count;
      maxSeverity = 'critical';
      break;
    }
  }

  // Check user agent patterns (same UA from multiple accounts)
  if (userAgent) {
    const { data: uaLikes } = await supabase
      .from('fit_likes')
      .select('user_id')
      .eq('user_agent', userAgent)
      .gte('created_at', new Date(Date.now() - 86400000).toISOString())
      .neq('user_id', userId);

    const uniqueUaUsers = new Set(uaLikes?.map(l => l.user_id) || []);
    
    if (uniqueUaUsers.size >= ABUSE_THRESHOLDS.suspicious_ua_count) {
      flags.push('suspicious_pattern');
      details.ua_accounts = uniqueUaUsers.size;
      maxSeverity = maxSeverity === 'critical' ? 'critical' : 'medium';
    }
  }

  return {
    suspicious: flags.length > 0,
    flags,
    severity: maxSeverity,
    details,
  };
}

/**
 * Creates abuse flags in the database
 */
export async function createAbuseFlags(
  supabaseUrl: string,
  supabaseKey: string,
  likeId: string,
  entryId: string,
  userId: string,
  detection: AbuseDetectionResult
): Promise<void> {
  if (!detection.suspicious) {
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  for (const flagType of detection.flags) {
    await supabase.from('fit_abuse_flags').insert({
      like_id: likeId,
      entry_id: entryId,
      user_id: userId,
      flag_type: flagType,
      details_json: detection.details,
      severity: detection.severity,
    });
  }
}

// ============================================================================
// Cleanup
// ============================================================================

/**
 * Cleans up expired rate limit records
 */
export async function cleanupExpiredRateLimits(
  supabaseUrl: string,
  supabaseKey: string
): Promise<number> {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  const { data, error } = await supabase
    .from('fit_rate_limits')
    .delete()
    .lt('window_end', new Date().toISOString())
    .select('id');

  if (error) {
    console.error('Failed to cleanup rate limits:', error);
    return 0;
  }

  return data?.length || 0;
}

/**
 * Reconciles like counts (fixes any drift between counter and actual count)
 */
export async function reconcileLikeCounts(
  supabaseUrl: string,
  supabaseKey: string,
  entryIds?: string[]
): Promise<{ updated: number; errors: number }> {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  let query = supabase.from('fit_entries').select('id');
  
  if (entryIds && entryIds.length > 0) {
    query = query.in('id', entryIds);
  }

  const { data: entries, error } = await query;

  if (error) {
    console.error('Failed to fetch entries for reconciliation:', error);
    return { updated: 0, errors: 1 };
  }

  let updated = 0;
  let errors = 0;

  for (const entry of entries || []) {
    try {
      // Call the recalculation function
      const { data, error: calcError } = await supabase.rpc(
        'recalculate_fit_entry_likes',
        { p_entry_id: entry.id }
      );

      if (calcError) {
        errors++;
        console.error(`Failed to reconcile entry ${entry.id}:`, calcError);
      } else {
        updated++;
      }
    } catch (err) {
      errors++;
      console.error(`Error reconciling entry ${entry.id}:`, err);
    }
  }

  return { updated, errors };
}

// ============================================================================
// Device Fingerprinting (Client-Side Helper)
// ============================================================================

/**
 * Generates a privacy-friendly device fingerprint on the client
 * This should be called from the browser
 */
export function generateDeviceFingerprint(): string {
  if (typeof window === 'undefined') {
    return 'server-side';
  }

  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    !!window.sessionStorage,
    !!window.localStorage,
  ];

  const fingerprint = components.join('|');
  
  // Create a simple hash (not cryptographic, just for fingerprinting)
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  return Math.abs(hash).toString(36);
}

// ============================================================================
// IP Address Extraction (Server-Side)
// ============================================================================

/**
 * Extracts the real IP address from a request
 * Handles proxies and load balancers
 */
export function extractIpAddress(req: any): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = forwarded.split(',').map((ip: string) => ip.trim());
    return ips[0]; // First IP is the client
  }

  return (
    req.headers['x-real-ip'] ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    '0.0.0.0'
  );
}

// ============================================================================
// Exports
// ============================================================================

export {
  ABUSE_THRESHOLDS,
  RATE_LIMIT_WINDOWS,
};

