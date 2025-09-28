import { createClient } from '@supabase/supabase-js';

// Only initialize server client in server environment
let supabaseServerInstance: any = null;

if (typeof window === 'undefined') {
  // Server-side only
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined;

  if (!supabaseUrl) {
    console.warn('NEXT_PUBLIC_SUPABASE_URL is not set.');
  }
  if (!serviceKey) {
    console.warn('SUPABASE_SERVICE_ROLE_KEY is not set. Server operations may fail.');
  }

  supabaseServerInstance = serviceKey && supabaseUrl
    ? createClient(supabaseUrl, serviceKey)
    : null;
} else {
  // Client-side - don't initialize server client
  console.warn('supabaseServer should not be used on client-side');
}

export const supabaseServer = supabaseServerInstance;


