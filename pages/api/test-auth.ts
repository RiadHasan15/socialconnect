import { NextApiRequest, NextApiResponse } from 'next';
import supabase from '../../utils/supabase/client';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get auth token from cookies or authorization header
    let authToken: string | null = null;
    const authHeader = req.headers.authorization;
    const cookies = req.headers.cookie || '';
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      authToken = authHeader.substring(7);
    } else {
      // Extract Supabase session from cookies
      const supabaseCookieMatch = cookies.match(/sb-kycpcmsfvawtvmtjseat-auth-token=([^;]+)/);
      if (supabaseCookieMatch) {
        try {
          const sessionData = JSON.parse(decodeURIComponent(supabaseCookieMatch[1]));
          authToken = sessionData.access_token;
        } catch (e) {
          // Failed to parse session cookie
        }
      }
    }
    
    // Check if we can get the current user session with the token
    let user: any = null;
    let userError: any = null;
    
    if (authToken) {
      try {
        const { data, error } = await supabase.auth.getUser(authToken);
        user = data.user;
        userError = error;
      } catch (err: any) {
        userError = { message: err.message };
      }
    } else {
      userError = { message: 'No auth token found' };
    }
    
    let authTest = {
      hasUser: !!user,
      userId: user?.id || null,
      email: user?.email || null,
      error: userError?.message || null,
      authToken: authToken ? 'present' : 'missing',
      cookiesFound: cookies.includes('sb-kycpcmsfvawtvmtjseat-auth-token') ? 'yes' : 'no'
    };

    // Check if we can query the profiles table with the current user session
    let profileTest: { accessible: boolean; profile: any; error: string | null } = { accessible: false, profile: null, error: null };
    if (user) {
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        
        profileTest = {
          accessible: !profileError,
          profile: profile ? { 
            username: (profile as any).username, 
            display_name: (profile as any).display_name,
            plan: (profile as any).plan 
          } : null,
          error: profileError?.message || null
        };
      } catch (err: any) {
        profileTest = {
          accessible: false,
          profile: null,
          error: err?.message || 'Profile query failed'
        };
      }
    }

    // Check if we can query posts
    let postsTest: { accessible: boolean; count: number; error: string | null } = { accessible: false, count: 0, error: null };
    try {
      const { data: posts, error: postsError, count } = await supabase
        .from('posts')
        .select('*', { count: 'exact' })
        .limit(1);
      
      postsTest = {
        accessible: !postsError,
        count: count || 0,
        error: postsError?.message || null
      };
    } catch (err: any) {
      postsTest = {
        accessible: false,
        count: 0,
        error: err?.message || 'Posts query failed'
      };
    }

    // Check authentication headers
    const authHeaders = {
      authorization: req.headers.authorization || null,
      cookie: req.headers.cookie ? 'present' : 'missing'
    };

    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      auth: authTest,
      profile: profileTest,
      posts: postsTest,
      headers: authHeaders,
      summary: {
        isAuthenticated: !!user,
        canAccessProfile: profileTest.accessible,
        canAccessPosts: postsTest.accessible,
        issues: [
          ...(!user ? ['User not authenticated'] : []),
          ...(!profileTest.accessible ? [`Profile access failed: ${profileTest.error}`] : []),
          ...(!postsTest.accessible ? [`Posts access failed: ${postsTest.error}`] : [])
        ]
      }
    });
  } catch (error: any) {
    console.error('Auth test error:', error);
    res.status(500).json({
      status: 'ERROR',
      error: error?.message || 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}