import { NextApiRequest, NextApiResponse } from 'next';
import supabase from '../../utils/supabase/client';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const cookies = req.headers.cookie || '';
    const authHeader = req.headers.authorization || '';
    
    // Parse cookies to find Supabase session
    const cookieEntries = cookies.split(';').map(c => c.trim().split('='));
    const cookieMap = Object.fromEntries(cookieEntries.filter(([key]) => key));
    
    const sessionCookie = cookieMap['sb-kycpcmsfvawtvmtjseat-auth-token'];
    
    let sessionData: any = null;
    let sessionError: string | null = null;
    
    if (sessionCookie) {
      try {
        sessionData = JSON.parse(decodeURIComponent(sessionCookie));
      } catch (e) {
        sessionError = 'Failed to parse session cookie';
      }
    }

    // Test different ways to get user
    const tests: any = {
      directGetSession: null,
      directGetUser: null,
      getSessionFromToken: null,
      getUserFromToken: null
    };

    // Test 1: Direct getSession
    try {
      const { data, error } = await supabase.auth.getSession();
      tests.directGetSession = {
        hasSession: !!data.session,
        hasUser: !!data.session?.user,
        userId: data.session?.user?.id || null,
        error: error?.message || null
      };
    } catch (e: any) {
      tests.directGetSession = { error: e.message };
    }

    // Test 2: Direct getUser 
    try {
      const { data, error } = await supabase.auth.getUser();
      tests.directGetUser = {
        hasUser: !!data.user,
        userId: data.user?.id || null,
        error: error?.message || null
      };
    } catch (e: any) {
      tests.directGetUser = { error: e.message };
    }

    // Test 3: Get session with token
    if (sessionData?.access_token) {
      try {
        const { data, error } = await supabase.auth.getSession();
        tests.getSessionFromToken = {
          hasSession: !!data.session,
          hasUser: !!data.session?.user,
          userId: data.session?.user?.id || null,
          error: error?.message || null
        };
      } catch (e: any) {
        tests.getSessionFromToken = { error: e.message };
      }
    }

    // Test 4: Get user with token
    if (sessionData?.access_token) {
      try {
        const { data, error } = await supabase.auth.getUser(sessionData.access_token);
        tests.getUserFromToken = {
          hasUser: !!data.user,
          userId: data.user?.id || null,
          error: error?.message || null
        };
      } catch (e: any) {
        tests.getUserFromToken = { error: e.message };
      }
    }

    res.status(200).json({
      timestamp: new Date().toISOString(),
      cookies: {
        present: !!cookies,
        count: Object.keys(cookieMap).length,
        hasSupabaseSession: !!sessionCookie,
        sessionParsed: !!sessionData,
        sessionError
      },
      sessionData: sessionData ? {
        hasAccessToken: !!sessionData.access_token,
        hasRefreshToken: !!sessionData.refresh_token,
        tokenType: sessionData.token_type,
        expiresAt: sessionData.expires_at,
        expiresIn: sessionData.expires_in,
        user: sessionData.user ? {
          id: sessionData.user.id,
          email: sessionData.user.email
        } : null
      } : null,
      authTests: tests,
      summary: {
        cookieExists: !!sessionCookie,
        cookieParsable: !!sessionData,
        hasAccessToken: !!(sessionData?.access_token),
        anyTestPassed: Object.values(tests).some((test: any) => test?.hasUser || test?.hasSession),
        recommendations: [
          ...(!sessionCookie ? ['No Supabase session cookie found - user may not be logged in'] : []),
          ...(sessionCookie && !sessionData ? ['Session cookie exists but cannot be parsed'] : []),
          ...(sessionData && !sessionData.access_token ? ['Session data exists but no access token'] : []),
          ...(sessionData?.access_token && !Object.values(tests).some((test: any) => test?.hasUser) ? ['Access token exists but all auth tests failed'] : [])
        ]
      }
    });
    
  } catch (error: any) {
    res.status(500).json({
      error: error?.message || 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}