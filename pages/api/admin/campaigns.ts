import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  // Get user from auth header and check admin status
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  try {
    switch (method) {
      case 'GET':
        return await handleGet(req, res);
      case 'POST':
        return await handlePost(req, res);
      case 'PUT':
        return await handlePut(req, res);
      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Admin campaigns API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/admin/campaigns - Get all campaigns
async function handleGet(req: NextApiRequest, res: NextApiResponse) {
  const { data: campaigns, error } = await supabase
    .from('referral_campaigns')
    .select(`
      *,
      referrals_count:referrals(count)
    `)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json({ campaigns: campaigns || [] });
}

// POST /api/admin/campaigns - Create new campaign
async function handlePost(req: NextApiRequest, res: NextApiResponse) {
  const {
    name,
    description,
    reward_rubies,
    bonus_rubies,
    start_date,
    end_date,
    is_active = true
  } = req.body;

  if (!name || !description || typeof reward_rubies !== 'number') {
    return res.status(400).json({ 
      error: 'name, description, and reward_rubies are required' 
    });
  }

  const { data: campaign, error } = await supabase
    .from('referral_campaigns')
    .insert({
      name,
      description,
      reward_rubies,
      bonus_rubies: bonus_rubies || null,
      start_date: start_date || null,
      end_date: end_date || null,
      is_active
    })
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(201).json({ campaign });
}

// PUT /api/admin/campaigns - Update campaign
async function handlePut(req: NextApiRequest, res: NextApiResponse) {
  const { id, ...updates } = req.body;

  if (!id) {
    return res.status(400).json({ error: 'Campaign ID is required' });
  }

  const { data: campaign, error } = await supabase
    .from('referral_campaigns')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.json({ campaign });
}