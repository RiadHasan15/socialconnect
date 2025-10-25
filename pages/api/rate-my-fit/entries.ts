/**
 * API endpoint for Rate My Fit entries
 * GET: List entries with pagination
 * POST: Create new entry (upload outfit image)
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import formidable from 'formidable';
import fs from 'fs/promises';
import type {
  CreateFitEntryResponse,
  GetFitEntriesResponse,
  FitEntryStatus,
  ErrorResponse,
} from '../../../types/rate-my-fit';
import {
  validatePromoLink,
  getCurrentMonthKey,
} from '../../../helpers/rateMyFitValidation';
import { validateImageServer } from '../../../helpers/rateMyFitValidation.server';
import {
  processAndUploadImage,
  deleteEntryImages,
} from '../../../helpers/rateMyFitImageProcessing';

// Disable body parser for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CreateFitEntryResponse | GetFitEntriesResponse | ErrorResponse>
) {
  if (req.method === 'GET') {
    return handleGetEntries(req, res);
  } else if (req.method === 'POST') {
    return handleCreateEntry(req, res);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// ============================================================================
// GET: List Entries
// ============================================================================

async function handleGetEntries(
  req: NextApiRequest,
  res: NextApiResponse<GetFitEntriesResponse | ErrorResponse>
) {
  try {
    const {
      month_key,
      sort = 'top',
      page = '1',
      limit = '20',
      status,
    } = req.query;

    const currentMonthKey = getCurrentMonthKey();
    const monthFilter = (month_key as string) || currentMonthKey;
    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100); // Max 100 per page
    const offset = (pageNum - 1) * limitNum;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Build query
    let query = supabase
      .from('fit_entries')
      .select('*', { count: 'exact' })
      .eq('month_key', monthFilter);

    // Filter by status (default to approved for public)
    if (status && status !== 'all') {
      query = query.eq('status', status as FitEntryStatus);
    } else if (!status) {
      query = query.eq('status', 'approved');
    }

    // Sorting
    if (sort === 'top') {
      query = query.order('like_count', { ascending: false })
        .order('created_at', { ascending: true }); // Tie-breaker: earlier entry wins
    } else {
      query = query.order('created_at', { ascending: false });
    }

    // Pagination
    query = query.range(offset, offset + limitNum - 1);

    const { data: entries, error, count } = await query;

    if (error) {
      if (error.code === 'PGRST205') {
        // Table doesn't exist
        console.error('fit_entries table does not exist:', error);
        return res.status(503).json({ 
          error: 'Rate My Fit feature not configured. Please contact administrator to set up the database schema.',
          code: 'SCHEMA_MISSING'
        });
      }
      console.error('Failed to fetch entries:', error);
      return res.status(500).json({ error: 'Failed to fetch entries' });
    }

    // Check if user has liked each entry (if authenticated)
    const authHeader = req.headers.authorization;
    let userId: string | null = null;

    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }

    const entriesWithLikeStatus = await Promise.all(
      (entries || []).map(async (entry) => {
        let userHasLiked = false;

        if (userId) {
          const { data: like, error: likeError } = await supabase
            .from('fit_likes')
            .select('id')
            .eq('entry_id', entry.id)
            .eq('user_id', userId)
            .eq('revoked', false)
            .single();

          if (likeError && likeError.code === 'PGRST205') {
            // Table doesn't exist - skip like status
            console.warn('fit_likes table does not exist, skipping like status');
          } else {
            userHasLiked = !!like;
          }
        }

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
          ...entry,
          user_has_liked: userHasLiked,
          user: user
        };
      })
    );

    const totalPages = Math.ceil((count || 0) / limitNum);

    return res.status(200).json({
      success: true,
      entries: entriesWithLikeStatus as any,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        total_pages: totalPages,
        has_more: pageNum < totalPages,
      },
    });
  } catch (error) {
    console.error('GET entries error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ============================================================================
// POST: Create Entry
// ============================================================================

async function handleCreateEntry(
  req: NextApiRequest,
  res: NextApiResponse<CreateFitEntryResponse | { error: string }>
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

    // Parse form data
    const form = formidable({
      maxFileSize: 3 * 1024 * 1024, // 3 MB
      filter: (part) => {
        return part.mimetype?.startsWith('image/') || false;
      },
    });

    const [fields, files] = await form.parse(req);

    const promoLink = fields.promo_link?.[0];
    const imageFile = files.image?.[0];

    if (!imageFile) {
      return res.status(400).json({ error: 'No image provided' });
    }

    // Validate promo link
    if (promoLink) {
      const linkValidation = validatePromoLink(promoLink);
      if (!linkValidation.valid) {
        return res.status(400).json({ error: linkValidation.error || 'Invalid promo link' });
      }
    }

    // Read image buffer
    const buffer = await fs.readFile(imageFile.filepath);

    // Validate image
    const imageValidation = await validateImageServer(buffer);
    if (!imageValidation.valid) {
      return res.status(400).json({ error: imageValidation.error || 'Invalid image' });
    }

    // Get settings
    const { data: settingsData, error: settingsError } = await supabase
      .from('fit_settings')
      .select('key, value')
      .eq('key', 'moderation_enabled')
      .single();

    if (settingsError && settingsError.code === 'PGRST205') {
      // Table doesn't exist - default to moderation enabled
      console.warn('fit_settings table does not exist, defaulting to moderation enabled');
    }

    const moderationEnabled = settingsData?.value === true || settingsData?.value === 'true';

    // Generate entry ID
    const entryId = crypto.randomUUID();

    // Process and upload images
    const processedImages = await processAndUploadImage(
      supabase,
      buffer,
      user.id,
      entryId,
      imageFile.originalFilename || 'upload.jpg'
    );

    // Clean up temp file
    await fs.unlink(imageFile.filepath).catch(() => {});

    // Validate promo link and sanitize
    const linkValidation = validatePromoLink(promoLink);
    const sanitizedPromoLink = linkValidation.sanitized_url || promoLink || null;

    // Create entry in database
    const monthKey = getCurrentMonthKey();
    const status: FitEntryStatus = moderationEnabled ? 'pending' : 'approved';

    const { data: entry, error: insertError } = await supabase
      .from('fit_entries')
      .insert({
        id: entryId,
        user_id: user.id,
        image_url_original: processedImages.original.url,
        image_url_large: processedImages.large.url,
        image_url_thumb: processedImages.thumb.url,
        promo_link: sanitizedPromoLink,
        status,
        month_key: monthKey,
        image_width: processedImages.original.width,
        image_height: processedImages.original.height,
        file_size: processedImages.original.size,
        mime_type: imageValidation.mime_type,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to create entry:', insertError);
      
      // Clean up uploaded images
      await deleteEntryImages(supabase, user.id, entryId);
      
      return res.status(500).json({ error: 'Failed to create entry' });
    }

    return res.status(201).json({
      success: true,
      entry,
      message: status === 'pending' 
        ? 'Entry submitted and awaiting moderation' 
        : 'Entry published successfully',
    });
  } catch (error) {
    console.error('POST entry error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

