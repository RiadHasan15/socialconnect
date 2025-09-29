import { createClient } from '@supabase/supabase-js';
import { NextApiRequest } from 'next';

// Service role client for admin operations (server-side only)
let supabaseAdminInstance: any = null;

if (typeof window === 'undefined') {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined;

  if (!supabaseUrl) {
    console.warn('NEXT_PUBLIC_SUPABASE_URL is not set.');
  }
  if (!serviceKey) {
    console.warn('SUPABASE_SERVICE_ROLE_KEY is not set. Admin operations may fail.');
  }

  supabaseAdminInstance = serviceKey && supabaseUrl
    ? createClient(supabaseUrl, serviceKey)
    : null;
}

export const supabaseAdmin = supabaseAdminInstance;


// Extract access token from Authorization header or Supabase auth cookies
function getAccessTokenFromRequest(req: NextApiRequest): string | null {
  // 1. Check Authorization header (Bearer token)
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '').trim();
  }

  // 2. Fallback to cookies
  const cookies = req.headers.cookie || '';
  const tokenMatch = cookies.match(/sb-kycpcmsfvawtvmtjseat-auth-token=([^;]+)/);
  if (tokenMatch) {
    try {
      const tokenData = JSON.parse(decodeURIComponent(tokenMatch[1]));
      return tokenData.access_token || null;
    } catch (e) {
      console.error('Error parsing auth token from cookies:', e);
      return null;
    }
  }
  return null;
}

// Create a Supabase client that can read access token from header or cookies
export function createServerSupabaseClient(req: NextApiRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  // Get access token from Authorization header or cookies
  const accessToken = getAccessTokenFromRequest(req);

  // Create client with token in global headers if available
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    },
    global: {
      headers: accessToken ? {
        Authorization: `Bearer ${accessToken}`
      } : {}
    }
  });
}

// Legacy export for backwards compatibility
export const supabaseServer = supabaseAdminInstance;


