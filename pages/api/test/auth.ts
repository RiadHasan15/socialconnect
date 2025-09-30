import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  console.log('Auth test - Headers:', req.headers.authorization);

  // Get user from auth header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ 
      error: 'Missing or invalid authorization header',
      received: authHeader ? 'Header present but invalid format' : 'No header'
    });
  }

  const token = authHeader.split(' ')[1];
  console.log('Auth test - Token length:', token?.length);

  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    console.log('Auth test - Auth error:', authError);
    return res.status(401).json({ 
      error: 'Invalid token',
      authError: authError?.message,
      userFound: !!user
    });
  }

  return res.json({
    message: 'Authentication successful',
    userId: user.id,
    email: user.email,
    tokenValid: true
  });
}