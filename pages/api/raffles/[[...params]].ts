import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schemas
const createRaffleSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  rich_description: z.any().optional(),
  image_url: z.string().url().optional(),
  start_time: z.string().datetime(),
  end_time: z.string().datetime(),
  max_entries_per_user: z.number().int().positive().default(10),
  max_total_entries: z.number().int().positive().optional(),
  min_entries_required: z.number().int().min(0).default(0).optional(),
  coin_entry_cost: z.number().int().min(0).default(0),
  ruby_entry_cost: z.number().int().min(0).default(0),
  winner_count: z.number().int().positive().default(1),
  show_on_feed: z.boolean().default(false),
});

const updateRaffleSchema = createRaffleSchema.partial();

const createPrizeSchema = z.object({
  raffle_id: z.string().uuid(),
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  image_url: z.string().url().optional(),
  quantity: z.number().int().positive().default(1),
  position: z.number().int().positive().default(1),
});

// Helper to verify admin access
async function verifyAdmin(userId: string) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .single();
    
  return profile?.is_admin === true;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;
  const raffleId = req.query.id as string;

  // --- BEGIN DEBUG LOGGING ---
  console.log('[Raffle API] Incoming request:', {
    method,
    url: req.url,
    query: req.query,
    headers: req.headers,
    body: req.body,
    time: new Date().toISOString()
  });
  // --- END DEBUG LOGGING ---

  // Get user from auth header (optional for GET requests)
  let userId: string | null = null;
  const authHeader = req.headers.authorization;
  let token = '';
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1] || '';
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      console.log('[Raffle API] Token received:', token);
      if (!authError && user) {
        userId = user.id;
        console.log('[Raffle API] User ID from token:', userId);
      } else {
        console.warn('[Raffle API] Supabase auth error:', authError, 'Token:', token);
      }
    } catch (err) {
      console.error('[Raffle API] Exception during Supabase auth.getUser:', err, 'Token:', token);
    }
  } else {
    console.warn('[Raffle API] No Authorization header found for protected endpoint.');
  }

  // Require authentication for non-GET methods
  if (method !== 'GET' && !userId) {
    console.error('[Raffle API] Authentication required for non-GET method. Token:', token, 'Headers:', req.headers);
    return res.status(401).json({ error: 'Authentication required. Please log in as an admin. Token: ' + (token || 'none') });
  }

  try {
    switch (method) {
      case 'GET':
        return await handleGet(req, res, userId);
      case 'POST':
        return await handlePost(req, res, userId!);
      case 'PUT':
        return await handlePut(req, res, userId!, raffleId);
      case 'DELETE':
        return await handleDelete(req, res, userId!, raffleId);
      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('[Raffle API] Uncaught error:', error, {
      method,
      userId,
      token,
      headers: req.headers,
      body: req.body
    });
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/raffles - List raffles (public for active, admin for all)
// GET /api/raffles/[id] - Get specific raffle
async function handleGet(req: NextApiRequest, res: NextApiResponse, userId: string | null) {
  const raffleId = req.query.id as string;
  const isAdmin = userId ? await verifyAdmin(userId) : false;
  
  if (raffleId) {
    // Get specific raffle
    let query = supabase
      .from('raffles')
      .select(`
        *,
        raffle_prizes (*),
        raffle_tasks (*),
        total_entries:raffle_entries(count),
        user_entries:raffle_entries!raffle_entries_user_id_fkey(count)
      `)
      .eq('id', raffleId);
    
    // Non-admins can only see active raffles
    if (!isAdmin) {
      query = query.in('status', ['live', 'coming_soon']);
    }
    
    const { data: raffle, error } = await query.single();
    
    if (error) {
      return res.status(404).json({ error: 'Raffle not found' });
    }
    
    // Get user's entries for this raffle (only if user is authenticated)
    let userEntries: any[] = [];
    if (userId) {
      const { data } = await supabase
        .from('raffle_entries')
        .select('*')
        .eq('raffle_id', raffleId)
        .eq('user_id', userId);
      userEntries = data || [];
    }
    
    return res.json({
      ...raffle,
      user_entries: userEntries,
      user_entry_count: userEntries.length
    });
  } else {
    // List raffles
    const { status, show_on_feed, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    let query = supabase
      .from('raffles')
      .select(`
        *,
        raffle_prizes (count),
        total_entries:raffle_entries(count)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + Number(limit) - 1);
    
    // Filter by status
    if (status && typeof status === 'string') {
      query = query.eq('status', status);
    } else if (!isAdmin) {
      // Non-admins only see active raffles
      query = query.in('status', ['live', 'coming_soon']);
    }
    
    // Filter by show_on_feed
    if (show_on_feed !== undefined) {
      query = query.eq('show_on_feed', show_on_feed === 'true');
    }
    
    const { data: raffles, error, count } = await query;
    
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    
    return res.json({
      raffles,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        pages: Math.ceil((count || 0) / Number(limit))
      }
    });
  }
}

// POST /api/raffles - Create raffle (admin only)
async function handlePost(req: NextApiRequest, res: NextApiResponse, userId: string) {
  // --- BEGIN DEBUG LOGGING ---
  console.log('[Raffle API] handlePost called:', {
    userId,
    body: req.body,
    headers: req.headers,
    time: new Date().toISOString()
  });
  // --- END DEBUG LOGGING ---

  const isAdmin = await verifyAdmin(userId);
  console.log('[Raffle API] Creating raffle. User ID:', userId, 'Is admin:', isAdmin);
  if (!isAdmin) {
    console.error('[Raffle API] Admin access denied for raffle creation. User ID:', userId, 'Headers:', req.headers);
    return res.status(403).json({ error: 'Admin access required', userId, isAdmin });
  }

  const validation = createRaffleSchema.safeParse(req.body);
  if (!validation.success) {
    console.error('[Raffle API] Invalid request data for raffle creation:', validation.error.errors, 'Body:', req.body);
    return res.status(400).json({ 
      error: 'Invalid request data', 
      details: validation.error.errors 
    });
  }

  const raffleData = validation.data;
  
  // Remove min_entries_required if it doesn't exist in the database yet
  const insertData: any = { ...raffleData, created_by: userId };
  
  // Check if the column exists, if not, remove it from the insert
  if (!insertData.min_entries_required && insertData.min_entries_required !== 0) {
    delete insertData.min_entries_required;
  }

  const { data: raffle, error } = await supabase
    .from('raffles')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error('[Raffle API] Supabase insert error:', error, 'Raffle data:', insertData);
    return res.status(500).json({ error: error.message });
  }

  console.log('[Raffle API] Raffle created successfully:', raffle);
  return res.status(201).json(raffle);
}

// PUT /api/raffles/[id] - Update raffle (admin only)
async function handlePut(req: NextApiRequest, res: NextApiResponse, userId: string, raffleId: string) {
  if (!(await verifyAdmin(userId))) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  const validation = updateRaffleSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: 'Invalid request data', 
      details: validation.error.errors 
    });
  }
  
  const { data: raffle, error } = await supabase
    .from('raffles')
    .update({
      ...validation.data,
      updated_at: new Date().toISOString()
    })
    .eq('id', raffleId)
    .select()
    .single();
  
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  
  return res.json(raffle);
}

// DELETE /api/raffles/[id] - Delete raffle (admin only)
async function handleDelete(req: NextApiRequest, res: NextApiResponse, userId: string, raffleId: string) {
  if (!(await verifyAdmin(userId))) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  // Check if raffle has entries
  const { data: entries } = await supabase
    .from('raffle_entries')
    .select('id')
    .eq('raffle_id', raffleId)
    .limit(1);
  
  if (entries && entries.length > 0) {
    return res.status(400).json({ 
      error: 'Cannot delete raffle with existing entries' 
    });
  }
  
  const { error } = await supabase
    .from('raffles')
    .delete()
    .eq('id', raffleId);
  
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  
  return res.status(204).end();
}

// Export validation schemas for use in other files
export { createRaffleSchema, updateRaffleSchema, createPrizeSchema };