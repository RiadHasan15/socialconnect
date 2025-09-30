import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Validation schema
const trackSignupSchema = z.object({
  referral_code: z.string().min(1),
  signup_ip: z.string().optional(),
  user_agent: z.string().optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  if (method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
    return await handleTrackSignup(req, res, user.id);
  } catch (error) {
    console.error('Track signup API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/raffles/track-signup - Track referral signup
async function handleTrackSignup(req: NextApiRequest, res: NextApiResponse, userId: string) {
  const validation = trackSignupSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ 
      error: 'Invalid request data', 
      details: validation.error.errors 
    });
  }

  const { referral_code, signup_ip, user_agent } = validation.data;

  // Get client IP if not provided
  const clientIp = signup_ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

  // Call Supabase function to track referral signup
  const { data, error } = await supabase.rpc('track_referral_signup', {
    p_referral_code: referral_code,
    p_signup_ip: clientIp,
    p_user_agent: user_agent || req.headers['user-agent']
  });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const result = data as { success: boolean; error?: string; [key: string]: any };

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  return res.json({
    message: 'Referral signup tracked successfully',
    ...result
  });
}