/**
 * Admin API endpoint for managing specific Rate My Fit prizes
 * PATCH: Update prize
 * DELETE: Delete prize
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type { AdminPrizeResponse } from '../../../../../types/rate-my-fit';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AdminPrizeResponse | { success: boolean; message: string } | { error: string }>
) {
  const { id: prizeId } = req.query;

  if (typeof prizeId !== 'string') {
    return res.status(400).json({ error: 'Invalid prize ID' });
  }

  if (req.method === 'PATCH') {
    return handleUpdate(req, res, prizeId);
  } else if (req.method === 'DELETE') {
    return handleDelete(req, res, prizeId);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// ============================================================================
// PATCH: Update Prize
// ============================================================================

async function handleUpdate(
  req: NextApiRequest,
  res: NextApiResponse<AdminPrizeResponse | { error: string }>,
  prizeId: string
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
      title,
      description,
      image_url,
      terms_md,
      start_at,
      end_at,
      is_active,
    } = req.body;

    // Build updates object
    const updates: any = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (image_url !== undefined) updates.image_url = image_url;
    if (terms_md !== undefined) updates.terms_md = terms_md;
    if (start_at !== undefined) updates.start_at = start_at;
    if (end_at !== undefined) updates.end_at = end_at;
    if (is_active !== undefined) updates.is_active = is_active;

    // Update prize
    const { data: prize, error: updateError } = await supabase
      .from('fit_prizes')
      .update(updates)
      .eq('id', prizeId)
      .select()
      .single();

    if (updateError) {
      console.error('Failed to update prize:', updateError);
      return res.status(500).json({ error: 'Failed to update prize' });
    }

    return res.status(200).json({
      success: true,
      prize,
      message: 'Prize updated successfully',
    });
  } catch (error) {
    console.error('PATCH prize error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ============================================================================
// DELETE: Delete Prize
// ============================================================================

async function handleDelete(
  req: NextApiRequest,
  res: NextApiResponse<{ success: boolean; message: string } | { error: string }>,
  prizeId: string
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

    // Delete prize
    const { error: deleteError } = await supabase
      .from('fit_prizes')
      .delete()
      .eq('id', prizeId);

    if (deleteError) {
      console.error('Failed to delete prize:', deleteError);
      return res.status(500).json({ error: 'Failed to delete prize' });
    }

    return res.status(200).json({
      success: true,
      message: 'Prize deleted successfully',
    });
  } catch (error) {
    console.error('DELETE prize error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

