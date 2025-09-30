import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schemas
const enterRaffleSchema = z.object({
  entry_count: z.number().int().positive().default(1),
  currency: z.enum(['coins', 'rubies']).default('coins'),
});

const generateReferralSchema = z.object({
  raffle_id: z.string().uuid().optional(),
});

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

  try {
    switch (method) {
      case 'POST':
        return await handleEntry(req, res, user.id);
      default:
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Raffle entry API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/raffles/entry - Enter raffle with coins/rubies
async function handleEntry(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const { raffle_id } = req.query;
  
  if (!raffle_id || typeof raffle_id !== 'string') {
    return res.status(400).json({ error: 'Raffle ID is required' });
  }
  
  const validation = enterRaffleSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: 'Invalid request data', 
      details: validation.error.errors 
    });
  }
  
  const { entry_count, currency } = validation.data;
  
  // Call Supabase function to enter raffle
  const { data, error } = await supabase.rpc('enter_raffle_with_currency', {
    p_raffle_id: raffle_id,
    p_entry_count: entry_count,
    p_currency: currency
  });
  
  if (error) {
    return res.status(500).json({ error: error.message });
  }
  
  const result = data as { success: boolean; error?: string; [key: string]: any };
  
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  
  return res.json({
    message: `Successfully entered raffle with ${entry_count} ${currency === 'coins' ? 'coin' : 'ruby'} entr${entry_count === 1 ? 'y' : 'ies'}`,
    ...result
  });
}