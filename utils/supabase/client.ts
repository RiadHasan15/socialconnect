import { createBrowserClient } from '@supabase/ssr';
import { Database } from '../../supabase/database.types';


const supabase = createBrowserClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'sb-kycpcmsfvawtvmtjseat-auth-token',
    },
  }
);

export default supabase;