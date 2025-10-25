/**
 * Admin API endpoint for managing specific Rate My Fit entries
 * PATCH: Update entry status, notes, or promo link
 * DELETE: Delete entry and its images
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import type {
  AdminUpdateEntryResponse,
  FitEntryStatus,
  ModerationAction,
} from '../../../../../types/rate-my-fit';
import { validatePromoLink } from '../../../../../helpers/rateMyFitValidation';
import { deleteEntryImages } from '../../../../../helpers/rateMyFitImageProcessing';

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AdminUpdateEntryResponse | { success: boolean; message: string } | { error: string }>
) {
  const { id: entryId } = req.query;

  if (typeof entryId !== 'string') {
    return res.status(400).json({ error: 'Invalid entry ID' });
  }

  if (req.method === 'PATCH') {
    return handleUpdate(req, res, entryId);
  } else if (req.method === 'DELETE') {
    return handleDelete(req, res, entryId);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// ============================================================================
// PATCH: Update Entry
// ============================================================================

async function handleUpdate(
  req: NextApiRequest,
  res: NextApiResponse<AdminUpdateEntryResponse | { error: string }>,
  entryId: string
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

    // Get existing entry
    const { data: entry, error: entryError } = await supabase
      .from('fit_entries')
      .select('*')
      .eq('id', entryId)
      .single();

    if (entryError || !entry) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    const { status, moderation_notes, promo_link } = req.body;

    // Validate inputs
    const updates: Partial<{
      status: FitEntryStatus;
      moderation_notes: string;
      promo_link: string | null;
    }> = {};

    if (status) {
      const validStatuses: FitEntryStatus[] = ['pending', 'approved', 'rejected', 'disqualified'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      updates.status = status;
    }

    if (moderation_notes !== undefined) {
      updates.moderation_notes = moderation_notes;
    }

    if (promo_link !== undefined) {
      const linkValidation = validatePromoLink(promo_link);
      if (!linkValidation.valid) {
        return res.status(400).json({ error: linkValidation.error || 'Invalid promo link' });
      }
      updates.promo_link = linkValidation.sanitized_url || null;
    }

    // Update entry
    const { data: updatedEntry, error: updateError } = await supabase
      .from('fit_entries')
      .update(updates)
      .eq('id', entryId)
      .select()
      .single();

    if (updateError) {
      console.error('Failed to update entry:', updateError);
      return res.status(500).json({ error: 'Failed to update entry' });
    }

    // Determine moderation action
    let action: ModerationAction = 'edit';
    if (status && status !== entry.status) {
      if (status === 'approved') action = 'approve';
      else if (status === 'rejected') action = 'reject';
      else if (status === 'disqualified') action = 'disqualify';
    }

    // Create moderation event
    const { data: moderationEvent, error: eventError } = await supabase
      .from('fit_moderation_events')
      .insert({
        entry_id: entryId,
        moderator_id: user.id,
        action,
        notes: moderation_notes || null,
        previous_status: entry.status,
        new_status: updates.status || entry.status,
      })
      .select()
      .single();

    if (eventError) {
      console.error('Failed to create moderation event:', eventError);
    }

    return res.status(200).json({
      success: true,
      entry: updatedEntry,
      moderation_event: moderationEvent!,
      message: 'Entry updated successfully',
    });
  } catch (error) {
    console.error('PATCH entry error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ============================================================================
// DELETE: Delete Entry
// ============================================================================

async function handleDelete(
  req: NextApiRequest,
  res: NextApiResponse<{ success: boolean; message: string } | { error: string }>,
  entryId: string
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

    // Get entry
    const { data: entry, error: entryError } = await supabase
      .from('fit_entries')
      .select('user_id')
      .eq('id', entryId)
      .single();

    if (entryError || !entry) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    // Delete images from storage
    await deleteEntryImages(supabase, entry.user_id, entryId);

    // Delete entry (cascade will delete likes, flags, etc.)
    const { error: deleteError } = await supabase
      .from('fit_entries')
      .delete()
      .eq('id', entryId);

    if (deleteError) {
      console.error('Failed to delete entry:', deleteError);
      return res.status(500).json({ error: 'Failed to delete entry' });
    }

    return res.status(200).json({
      success: true,
      message: 'Entry deleted successfully',
    });
  } catch (error) {
    console.error('DELETE entry error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

