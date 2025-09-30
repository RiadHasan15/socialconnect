import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { questId } = req.query;

    if (!questId || typeof questId !== 'string') {
      return res.status(400).json({ error: 'Quest ID is required' });
    }

    // TODO: Add admin authentication check here
    
    switch (req.method) {
      case 'PUT':
        return handleUpdateQuest(req, res, questId);
      case 'DELETE':
        return handleDeleteQuest(req, res, questId);
      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Error in quest API:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// PUT /api/admin/quests/[questId] - Update quest
async function handleUpdateQuest(req: NextApiRequest, res: NextApiResponse, questId: string) {
  try {
    const {
      title,
      description,
      ruby_reward,
      active,
      max_claims_per_user,
      cooldown_seconds,
      starts_at,
      ends_at
    } = req.body;

    // Validate required fields
    if (!title || ruby_reward === undefined) {
      return res.status(400).json({ error: 'Missing required fields: title, ruby_reward' });
    }

    // Check if quest exists
    const { data: existingQuest, error: fetchError } = await supabase
      .from('quests')
      .select('*')
      .eq('id', questId)
      .single();

    if (fetchError || !existingQuest) {
      return res.status(404).json({ error: 'Quest not found' });
    }

    // Update quest
    const questData = {
      title,
      description: description || null,
      ruby_reward: parseInt(ruby_reward),
      active: !!active,
      max_claims_per_user: parseInt(max_claims_per_user) || 1,
      cooldown_seconds: parseInt(cooldown_seconds) || 0,
      starts_at: starts_at ? new Date(starts_at).toISOString() : null,
      ends_at: ends_at ? new Date(ends_at).toISOString() : null,
      updated_at: new Date().toISOString()
    };

    const { data: quest, error } = await supabase
      .from('quests')
      .update(questData)
      .eq('id', questId)
      .select()
      .single();

    if (error) {
      console.error('Error updating quest:', error);
      return res.status(500).json({ error: 'Failed to update quest' });
    }

    return res.json({ quest, message: 'Quest updated successfully' });
  } catch (error) {
    console.error('Error in handleUpdateQuest:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// DELETE /api/admin/quests/[questId] - Delete quest
async function handleDeleteQuest(req: NextApiRequest, res: NextApiResponse, questId: string) {
  try {
    // Check if quest exists
    const { data: existingQuest, error: fetchError } = await supabase
      .from('quests')
      .select('*')
      .eq('id', questId)
      .single();

    if (fetchError || !existingQuest) {
      return res.status(404).json({ error: 'Quest not found' });
    }

    // Delete quest progress first (cascade)
    await supabase
      .from('user_quest_progress')
      .delete()
      .eq('quest_id', questId);

    // Delete quest
    const { error } = await supabase
      .from('quests')
      .delete()
      .eq('id', questId);

    if (error) {
      console.error('Error deleting quest:', error);
      return res.status(500).json({ error: 'Failed to delete quest' });
    }

    return res.json({ message: 'Quest deleted successfully' });
  } catch (error) {
    console.error('Error in handleDeleteQuest:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}