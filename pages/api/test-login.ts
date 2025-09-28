import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Import Supabase client here to avoid issues
    const { supabase } = await import('../../supabase/client');
    
    console.log('🔄 Testing sign in with email/password...');
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    console.log('📊 Sign in result:', {
      hasUser: !!data.user,
      hasSession: !!data.session,
      error: error?.message
    });

    if (error) {
      return res.status(400).json({
        error: error.message,
        code: error.name
      });
    }

    if (data.session) {
      // Set the session cookie manually
      const sessionData = {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
        expires_at: data.session.expires_at,
        token_type: data.session.token_type,
        user: data.session.user
      };

      const cookieValue = encodeURIComponent(JSON.stringify(sessionData));
      
      res.setHeader('Set-Cookie', [
        `sb-kycpcmsfvawtvmtjseat-auth-token=${cookieValue}; Path=/; HttpOnly=false; Secure=true; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`
      ]);
    }

    res.status(200).json({
      success: true,
      user: data.user ? {
        id: data.user.id,
        email: data.user.email,
        created_at: data.user.created_at
      } : null,
      session: data.session ? {
        expires_at: data.session.expires_at,
        token_type: data.session.token_type
      } : null
    });

  } catch (error: any) {
    console.error('❌ Auth test error:', error);
    res.status(500).json({
      error: error?.message || 'Internal server error'
    });
  }
}