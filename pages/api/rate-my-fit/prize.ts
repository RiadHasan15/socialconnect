/**
 * API endpoint for Rate My Fit prizes
 * GET: Get prize for a specific month
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type { GetPrizeResponse, ErrorResponse } from '../../../types/rate-my-fit';
import { getCurrentMonthKey, validateMonthKey } from '../../../helpers/rateMyFitValidation';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GetPrizeResponse | ErrorResponse>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { month_key } = req.query;

    const currentMonthKey = getCurrentMonthKey();
    const monthFilter = (month_key as string) || currentMonthKey;

    // Validate month key
    if (!validateMonthKey(monthFilter)) {
      return res.status(400).json({ error: 'Invalid month key format (must be YYYY-MM)' });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get active prize for the month
    const { data: prize, error } = await supabase
      .from('fit_prizes')
      .select('*')
      .eq('month_key', monthFilter)
      .eq('is_active', true)
      .single();

    if (error) {
      if (error.code === 'PGRST205') {
        // Table doesn't exist
        console.error('fit_prizes table does not exist:', error);
        return res.status(503).json({ 
          error: 'Rate My Fit feature not configured. Please contact administrator to set up the database schema.',
          code: 'SCHEMA_MISSING'
        });
      } else if (error.code !== 'PGRST116') {
        // Error other than "not found"
        console.error('Failed to fetch prize:', error);
        return res.status(500).json({ error: 'Failed to fetch prize' });
      }
    }

    return res.status(200).json({
      success: true,
      prize: prize || null,
    });
  } catch (error) {
    console.error('GET prize error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

