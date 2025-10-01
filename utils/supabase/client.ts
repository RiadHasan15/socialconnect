import { createBrowserClient } from '@supabase/ssr';
import { Database } from '../../supabase/database.types';
import { SUPABASE_CONFIG, validateSupabaseConfig } from './config';

console.log('[SUPABASE CLIENT] Creating browser Supabase client');

try {
  validateSupabaseConfig();
} catch (error) {
  console.error('[SUPABASE CLIENT] Configuration error:', error.message);
  // Don't throw in production to prevent complete app failure
  if (process.env.NODE_ENV === 'development') {
    throw error;
  }
}

const supabase = createBrowserClient<Database>(
  SUPABASE_CONFIG.url,
  SUPABASE_CONFIG.anonKey,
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