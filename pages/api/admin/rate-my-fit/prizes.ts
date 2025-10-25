/**
 * Admin API endpoint for managing Rate My Fit prizes
 * GET: List all prizes
 * POST: Create a new prize
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type {
  AdminPrizeResponse,
  FitPrize,
} from '../../../../types/rate-my-fit';
import { validateMonthKey } from '../../../../helpers/rateMyFitValidation';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AdminPrizeResponse | { prizes: FitPrize[] } | { error: string }>
) {
  if (req.method === 'GET') {
    return handleGetPrizes(req, res);
  } else if (req.method === 'POST') {
    return handleCreatePrize(req, res);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// ============================================================================
// GET: List Prizes
// ============================================================================

async function handleGetPrizes(
  req: NextApiRequest,
  res: NextApiResponse<{ prizes: FitPrize[] } | { error: string }>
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

    // Fetch all prizes
    const { data: prizes, error } = await supabase
      .from('fit_prizes')
      .select('*')
      .order('month_key', { ascending: false });

    if (error) {
      console.error('Failed to fetch prizes:', error);
      return res.status(500).json({ error: 'Failed to fetch prizes' });
    }

    return res.status(200).json({ prizes: prizes || [] });
  } catch (error) {
    console.error('GET prizes error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ============================================================================
// POST: Create Prize
// ============================================================================

async function handleCreatePrize(
  req: NextApiRequest,
  res: NextApiResponse<AdminPrizeResponse | { error: string }>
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
      month_key,
      title,
      description,
      image_url,
      terms_md,
      start_at,
      end_at,
    } = req.body;

    // Validate required fields
    if (!month_key || !title || !start_at || !end_at) {
      return res.status(400).json({ 
        error: 'Missing required fields: month_key, title, start_at, end_at' 
      });
    }

    // Validate month key
    if (!validateMonthKey(month_key)) {
      return res.status(400).json({ error: 'Invalid month key format (must be YYYY-MM)' });
    }

    // Check for existing active prize in this month
    const { data: existing } = await supabase
      .from('fit_prizes')
      .select('id')
      .eq('month_key', month_key)
      .eq('is_active', true)
      .single();

    if (existing) {
      return res.status(400).json({ 
        error: 'An active prize already exists for this month. Deactivate it first.' 
      });
    }

    // Create prize
    const { data: prize, error: insertError } = await supabase
      .from('fit_prizes')
      .insert({
        month_key,
        title,
        description: description || null,
        image_url: image_url || null,
        terms_md: terms_md || null,
        start_at,
        end_at,
        is_active: true,
        created_by: user.id,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to create prize:', insertError);
      return res.status(500).json({ error: 'Failed to create prize' });
    }

    return res.status(201).json({
      success: true,
      prize,
      message: 'Prize created successfully',
    });
  } catch (error) {
    console.error('POST prize error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

