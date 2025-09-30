import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // TODO: Add admin authentication check here
    
    switch (req.method) {
      case 'GET':
        return handleGetQuests(req, res);
      case 'POST':
        return handleCreateQuest(req, res);
      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Error in quests API:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/admin/quests - Get all quests
async function handleGetQuests(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { data: quests, error } = await supabase
      .from('quests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching quests:', error);
      return res.status(500).json({ error: 'Failed to fetch quests' });
    }

    return res.json({ quests: quests || [] });
  } catch (error) {
    console.error('Error in handleGetQuests:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/admin/quests - Create new quest
async function handleCreateQuest(req: NextApiRequest, res: NextApiResponse) {
  try {
    const {
      slug,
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
    if (!slug || !title || !ruby_reward) {
      return res.status(400).json({ error: 'Missing required fields: slug, title, ruby_reward' });
    }

    // Check if slug already exists
    const { data: existingQuest } = await supabase
      .from('quests')
      .select('slug')
      .eq('slug', slug)
      .single();

    if (existingQuest) {
      return res.status(400).json({ error: 'Quest with this slug already exists' });
    }

    // Create quest
    const questData = {
      slug,
      title,
      description: description || null,
      ruby_reward: parseInt(ruby_reward),
      active: !!active,
      max_claims_per_user: parseInt(max_claims_per_user) || 1,
      cooldown_seconds: parseInt(cooldown_seconds) || 0,
      starts_at: starts_at ? new Date(starts_at).toISOString() : null,
      ends_at: ends_at ? new Date(ends_at).toISOString() : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data: quest, error } = await supabase
      .from('quests')
      .insert([questData])
      .select()
      .single();

    if (error) {
      console.error('Error creating quest:', error);
      return res.status(500).json({ error: 'Failed to create quest' });
    }

    return res.json({ quest, message: 'Quest created successfully' });
  } catch (error) {
    console.error('Error in handleCreateQuest:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}