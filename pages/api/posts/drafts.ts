import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import * as z from 'zod';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schema for post drafts
const postDraftSchema = z.object({
  title: z.string().optional(),
  draft_content: z.string().optional(),
  content_text: z.string().optional(),
  media_urls: z.array(z.string()).optional(),
  media_types: z.array(z.string()).optional(),
  is_premium: z.boolean().optional(),
  pay_per_post_price: z.number().optional(),
  location: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  is_scheduled: z.boolean().optional(),
  scheduled_for: z.string().optional(),
  embed_url: z.string().optional(),
  social_media_platform: z.string().optional(),
});

const updateDraftSchema = postDraftSchema.partial();

// Helper function to get user from token
async function getUserFromToken(req: NextApiRequest) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    throw new Error('No authorization token provided');
  }

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    throw new Error('Invalid token');
  }

  return user;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Get user from token
    const user = await getUserFromToken(req);

    switch (req.method) {
      case 'GET':
        return await getDrafts(req, res, user.id);
      case 'POST':
        return await createDraft(req, res, user.id);
      case 'PUT':
        return await updateDraft(req, res, user.id);
      case 'DELETE':
        return await deleteDraft(req, res, user.id);
      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Post drafts API error:', error);
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

// GET - Fetch all drafts for user
async function getDrafts(req: NextApiRequest, res: NextApiResponse, userId: string) {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from('post_drafts')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .range(offset, offset + Number(limit) - 1);

    // Add search functionality
    if (search && typeof search === 'string') {
      query = query.or(`title.ilike.%${search}%,draft_content.ilike.%${search}%`);
    }

    const { data: drafts, error, count } = await query;

    if (error) {
      console.error('Error fetching drafts:', error);
      return res.status(500).json({ error: 'Failed to fetch drafts' });
    }

    return res.status(200).json({
      drafts: drafts || [],
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit))
      }
    });
  } catch (error) {
    console.error('Error in getDrafts:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST - Create new draft
async function createDraft(req: NextApiRequest, res: NextApiResponse, userId: string) {
  try {
    const validatedData = postDraftSchema.parse(req.body);

    const { data: draft, error } = await supabase
      .from('post_drafts')
      .insert({
        user_id: userId,
        ...validatedData,
        scheduled_for: validatedData.scheduled_for ? new Date(validatedData.scheduled_for) : null
      })
      .select('*')
      .single();

    if (error) {
      console.error('Error creating draft:', error);
      return res.status(500).json({ error: 'Failed to create draft' });
    }

    return res.status(201).json({ draft });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error in createDraft:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// PUT - Update existing draft
async function updateDraft(req: NextApiRequest, res: NextApiResponse, userId: string) {
  try {
    const { id } = req.query;
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ error: 'Draft ID is required' });
    }

    const validatedData = updateDraftSchema.parse(req.body);

    const { data: draft, error } = await supabase
      .from('post_drafts')
      .update({
        ...validatedData,
        scheduled_for: validatedData.scheduled_for ? new Date(validatedData.scheduled_for) : undefined
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      console.error('Error updating draft:', error);
      return res.status(500).json({ error: 'Failed to update draft' });
    }

    if (!draft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    return res.status(200).json({ draft });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    console.error('Error in updateDraft:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// DELETE - Delete draft
async function deleteDraft(req: NextApiRequest, res: NextApiResponse, userId: string) {
  try {
    const { id } = req.query;
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ error: 'Draft ID is required' });
    }

    const { error } = await supabase
      .from('post_drafts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting draft:', error);
      return res.status(500).json({ error: 'Failed to delete draft' });
    }

    return res.status(200).json({ message: 'Draft deleted successfully' });
  } catch (error) {
    console.error('Error in deleteDraft:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}