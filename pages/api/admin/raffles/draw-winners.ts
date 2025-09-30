import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schema
const drawWinnersSchema = z.object({
  raffle_id: z.string().uuid(),
  confirm: z.boolean().default(false),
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

  // Get user from auth header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Verify admin access
  if (!(await verifyAdmin(user.id))) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  try {
    switch (method) {
      case 'POST':
        return await handleDrawWinners(req, res, user.id);
      case 'GET':
        return await handleGetWinners(req, res);
      default:
        res.setHeader('Allow', ['POST', 'GET']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Draw winners API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/admin/raffles/draw-winners - Draw raffle winners
async function handleDrawWinners(req: NextApiRequest, res: NextApiResponse, adminId: string) {
  const validation = drawWinnersSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: 'Invalid request data', 
      details: validation.error.errors 
    });
  }

  const { raffle_id, confirm } = validation.data;

  if (!confirm) {
    return res.status(400).json({ 
      error: 'Please confirm that you want to draw winners. This action cannot be undone.' 
    });
  }

  // Call Supabase function to draw winners
  const { data, error } = await supabase.rpc('draw_raffle_winners', {
    p_raffle_id: raffle_id,
    p_admin_id: adminId
  });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const result = data as { success: boolean; error?: string; [key: string]: any };

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  // Get detailed winner information
  const { data: winners } = await supabase
    .from('raffle_winners')
    .select(`
      *,
      user:profiles!raffle_winners_user_id_fkey(display_name, avatar_url),
      prize:raffle_prizes(name, description, image_url)
    `)
    .eq('raffle_id', raffle_id)
    .order('position');

  return res.json({
    message: 'Winners drawn successfully',
    ...result,
    winners: winners
  });
}

// GET /api/admin/raffles/draw-winners?raffle_id=... - Get raffle winners
async function handleGetWinners(req: NextApiRequest, res: NextApiResponse) {
  const { raffle_id } = req.query;

  if (!raffle_id || typeof raffle_id !== 'string') {
    return res.status(400).json({ error: 'Raffle ID is required' });
  }

  // Get winners for the raffle
  const { data: winners, error } = await supabase
    .from('raffle_winners')
    .select(`
      *,
      user:profiles!raffle_winners_user_id_fkey(display_name, avatar_url, email),
      prize:raffle_prizes(name, description, image_url, quantity),
      raffle:raffles(title, status)
    `)
    .eq('raffle_id', raffle_id)
    .order('position');

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json({ winners });
}