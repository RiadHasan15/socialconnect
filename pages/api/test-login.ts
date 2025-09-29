if (process.env.NODE_ENV !== 'production') {
  // eslint-disable-next-line no-console
  console.log('[API test-login] File loaded');
}

import { NextApiRequest, NextApiResponse } from 'next';
import { createApiRouteClient } from '../../utils/supabase/server';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log('[API test-login] Handler called', { method: req.method, url: req.url, headers: req.headers, body: req.body });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }


    // Use SSR-compliant Supabase client
    const supabase = await createApiRouteClient(req, res);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.error('[API test-login] Login error:', error);
      }
      return res.status(400).json({
        error: error.message,
        code: error.name
      });
    }

    // The SSR client will set the session cookie automatically if login is successful
    // Explicitly set the session cookie in SSR/server
    if (data.session) {
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.log('[API test-login] Calling setSession with:', {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        });
      }
      try {
        const setSessionResult = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        });
        if (process.env.NODE_ENV !== 'production') {
          // eslint-disable-next-line no-console
          console.log('[API test-login] setSession result:', setSessionResult);
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('[API test-login] setSession error:', err);
      }
    }
    // Debug: log all response headers after login
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.log('[API test-login] Response headers:', res.getHeaders());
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