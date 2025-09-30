import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import * as z from 'zod';
import { AutomatedQuestService } from '../../../../helpers/automatedQuestService';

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
    const { id } = req.query;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ error: 'Draft ID is required' });
    }

    switch (req.method) {
      case 'GET':
        return await getDraft(req, res, user.id, id);
      case 'PUT':
        return await updateDraft(req, res, user.id, id);
      case 'DELETE':
        return await deleteDraft(req, res, user.id, id);
      case 'POST':
        // Handle special actions like "publish"
        return await handleDraftAction(req, res, user.id, id);
      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE', 'POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Post draft API error:', error);
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

// GET - Fetch specific draft
async function getDraft(req: NextApiRequest, res: NextApiResponse, userId: string, draftId: string) {
  try {
    const { data: draft, error } = await supabase
      .from('post_drafts')
      .select('*')
      .eq('id', draftId)
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Error fetching draft:', error);
      return res.status(500).json({ error: 'Failed to fetch draft' });
    }

    if (!draft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    return res.status(200).json({ draft });
  } catch (error) {
    console.error('Error in getDraft:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// PUT - Update specific draft
async function updateDraft(req: NextApiRequest, res: NextApiResponse, userId: string, draftId: string) {
  try {
    const validatedData = postDraftSchema.partial().parse(req.body);

    const { data: draft, error } = await supabase
      .from('post_drafts')
      .update({
        ...validatedData,
        scheduled_for: validatedData.scheduled_for ? new Date(validatedData.scheduled_for) : undefined
      })
      .eq('id', draftId)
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

// DELETE - Delete specific draft
async function deleteDraft(req: NextApiRequest, res: NextApiResponse, userId: string, draftId: string) {
  try {
    const { error } = await supabase
      .from('post_drafts')
      .delete()
      .eq('id', draftId)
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

// POST - Handle draft actions (like publish)
async function handleDraftAction(req: NextApiRequest, res: NextApiResponse, userId: string, draftId: string) {
  try {
    const { action } = req.body;

    switch (action) {
      case 'publish':
        return await publishDraft(req, res, userId, draftId);
      case 'duplicate':
        return await duplicateDraft(req, res, userId, draftId);
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
  } catch (error) {
    console.error('Error in handleDraftAction:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Publish draft as actual post
async function publishDraft(req: NextApiRequest, res: NextApiResponse, userId: string, draftId: string) {
  try {
    // Get the draft
    const { data: draft, error: fetchError } = await supabase
      .from('post_drafts')
      .select('*')
      .eq('id', draftId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !draft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    // Create the post from draft
    const { data: post, error: postError } = await supabase
      .from('posts')
      .insert({
        user_id: userId,
        caption: draft.title,
        content_text: draft.draft_content || draft.content_text,
        media_urls: draft.media_urls,
        media_types: draft.media_types,
        is_premium: draft.is_premium,
        location: draft.location,
        hashtags: draft.hashtags,
        scheduled_at: draft.scheduled_for
      })
      .select('*')
      .single();

    if (postError) {
      console.error('Error creating post from draft:', postError);
      return res.status(500).json({ error: 'Failed to publish post' });
    }

    // Process quest triggers for post creation
    try {
      await AutomatedQuestService.processPostCreationQuest(userId);
    } catch (questError) {
      console.log('Quest processing error (non-blocking):', questError);
      // Don't fail the request if quest processing fails
    }

    // Delete the draft after successful post creation
    const { error: deleteError } = await supabase
      .from('post_drafts')
      .delete()
      .eq('id', draftId)
      .eq('user_id', userId);

    if (deleteError) {
      console.error('Error deleting draft after publish:', deleteError);
      // Don't fail the request, just log the error
    }

    return res.status(201).json({ 
      message: 'Draft published successfully',
      post 
    });
  } catch (error) {
    console.error('Error in publishDraft:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Duplicate draft
async function duplicateDraft(req: NextApiRequest, res: NextApiResponse, userId: string, draftId: string) {
  try {
    // Get the original draft
    const { data: originalDraft, error: fetchError } = await supabase
      .from('post_drafts')
      .select('*')
      .eq('id', draftId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !originalDraft) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    // Create duplicate (remove id and timestamps)
    const { id, created_at, updated_at, ...draftData } = originalDraft;
    
    const { data: duplicatedDraft, error: createError } = await supabase
      .from('post_drafts')
      .insert({
        ...draftData,
        title: `${draftData.title} (Copy)`
      })
      .select('*')
      .single();

    if (createError) {
      console.error('Error duplicating draft:', createError);
      return res.status(500).json({ error: 'Failed to duplicate draft' });
    }

    return res.status(201).json({ 
      message: 'Draft duplicated successfully',
      draft: duplicatedDraft 
    });
  } catch (error) {
    console.error('Error in duplicateDraft:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}