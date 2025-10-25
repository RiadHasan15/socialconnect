/**
 * Admin API endpoint for managing specific abuse flags
 * PATCH: Resolve an abuse flag
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type { AdminResolveAbuseFlagResponse } from '../../../../../types/rate-my-fit';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AdminResolveAbuseFlagResponse | { error: string }>
) {
  const { id: flagId } = req.query;

  if (typeof flagId !== 'string') {
    return res.status(400).json({ error: 'Invalid flag ID' });
  }

  if (req.method !== 'PATCH') {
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

    const { resolution_notes } = req.body;

    if (!resolution_notes) {
      return res.status(400).json({ error: 'Resolution notes are required' });
    }

    // Update flag
    const { data: flag, error: updateError } = await supabase
      .from('fit_abuse_flags')
      .update({
        resolved: true,
        resolved_at: new Date().toISOString(),
        resolver_id: user.id,
        resolution_notes,
      })
      .eq('id', flagId)
      .select()
      .single();

    if (updateError) {
      console.error('Failed to resolve flag:', updateError);
      return res.status(500).json({ error: 'Failed to resolve flag' });
    }

    return res.status(200).json({
      success: true,
      flag,
      message: 'Abuse flag resolved successfully',
    });
  } catch (error) {
    console.error('PATCH abuse flag error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

