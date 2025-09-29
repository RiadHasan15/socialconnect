import { createBrowserClient } from '@supabase/ssr';
import { Database } from '../../supabase/database.types';



console.log('[SUPABASE CLIENT] Creating browser Supabase client');
const supabase = createBrowserClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'sb-kycpcmsfvawtvmtjseat-auth-token',
      flowType: 'pkce',
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      debug: process.env.NODE_ENV === 'development'
    },
  }
);

export default supabase;