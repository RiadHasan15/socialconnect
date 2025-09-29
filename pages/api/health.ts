import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Test environment variables
    const hasSupabaseUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
    const hasSupabaseKey = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const hasServiceKey = !!process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Test Supabase connection
  const supabase = (await import('../../utils/supabase/client')).default;
    const { data: testData, error } = await supabase
      .from('profiles')
      .select('id')
      .limit(1);

    return res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      environment: {
        hasSupabaseUrl,
        hasSupabaseKey,
        hasServiceKey,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 20) + '...',
      },
      database: {
        connected: !error,
        error: error?.message,
        testQuery: !!testData,
      }
    });
  } catch (error: any) {
    return res.status(500).json({
      status: 'ERROR',
      error: error.message,
      stack: error.stack
    });
  }
}