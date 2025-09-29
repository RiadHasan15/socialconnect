import { NextApiRequest, NextApiResponse } from 'next';
import supabase from '../../utils/supabase/client';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Check environment variables
    const envCheck = {
      NODE_ENV: process.env.NODE_ENV,
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasSupabaseAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      hasSupabaseServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      hasSiteUrl: !!process.env.NEXT_PUBLIC_SITE_URL,
      hasAppUrl: !!process.env.NEXT_PUBLIC_APP_URL,
      hasNextAuthUrl: !!process.env.NEXTAUTH_URL,
      hasAdminBaseUrl: !!process.env.ADMIN_BASE_URL,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
      nextAuthUrl: process.env.NEXTAUTH_URL,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 30) + '...',
    };

    // Test Supabase connection
    let supabaseTest: { connected: boolean; error: string | null; count: number } = { connected: false, error: null, count: 0 };
    try {
      const { data, error, count } = await supabase
        .from('posts')
        .select('id', { count: 'exact' })
        .limit(1);
      
      supabaseTest = {
        connected: !error,
        error: error?.message || null,
        count: count || 0
      };
    } catch (err: any) {
      supabaseTest = {
        connected: false,
        error: err?.message || 'Unknown error',
        count: 0
      };
    }

    // Test profiles table access
    let profilesTest: { accessible: boolean; error: string | null; count: number } = { accessible: false, error: null, count: 0 };
    try {
      const { data, error, count } = await supabase
        .from('profiles')
        .select('id', { count: 'exact' })
        .limit(1);
      
      profilesTest = {
        accessible: !error,
        error: error?.message || null,
        count: count || 0
      };
    } catch (err: any) {
      profilesTest = {
        accessible: false,
        error: err?.message || 'Unknown error',
        count: 0
      };
    }

    // Test host and origin information
    const hostInfo = {
      host: req.headers.host,
      userAgent: req.headers['user-agent'],
      origin: req.headers.origin,
      referer: req.headers.referer,
    };

    const debugInfo = {
      timestamp: new Date().toISOString(),
      environment: envCheck,
      supabase: supabaseTest,
      profiles: profilesTest,
      host: hostInfo,
      url: req.url,
      method: req.method
    };

    res.status(200).json({
      status: 'OK',
      debug: debugInfo,
      summary: {
        allEnvironmentVarsPresent: envCheck.hasSupabaseUrl && envCheck.hasSupabaseAnonKey && envCheck.hasSupabaseServiceKey && envCheck.hasSiteUrl && envCheck.hasAppUrl,
        supabaseWorking: supabaseTest.connected,
        profilesWorking: profilesTest.accessible,
        issues: [
          ...(!envCheck.hasSupabaseUrl ? ['Missing NEXT_PUBLIC_SUPABASE_URL'] : []),
          ...(!envCheck.hasSupabaseAnonKey ? ['Missing NEXT_PUBLIC_SUPABASE_ANON_KEY'] : []),
          ...(!envCheck.hasSupabaseServiceKey ? ['Missing SUPABASE_SERVICE_ROLE_KEY'] : []),
          ...(!envCheck.hasSiteUrl ? ['Missing NEXT_PUBLIC_SITE_URL'] : []),
          ...(!envCheck.hasAppUrl ? ['Missing NEXT_PUBLIC_APP_URL'] : []),
          ...(!supabaseTest.connected ? [`Supabase connection failed: ${supabaseTest.error}`] : []),
          ...(!profilesTest.accessible ? [`Profiles table access failed: ${profilesTest.error}`] : [])
        ]
      }
    });
  } catch (error: any) {
    console.error('Debug endpoint error:', error);
    res.status(500).json({
      status: 'ERROR',
      error: error?.message || 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}