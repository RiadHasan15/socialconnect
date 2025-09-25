import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined;

if (!supabaseUrl) {
  // eslint-disable-next-line no-console
  console.warn('NEXT_PUBLIC_SUPABASE_URL is not set.');
}
if (!serviceKey) {
  // eslint-disable-next-line no-console
  console.warn('SUPABASE_SERVICE_ROLE_KEY is not set. Server operations may fail.');
}

export const supabaseServer = serviceKey && supabaseUrl
  ? createClient(supabaseUrl, serviceKey)
  : (null as any);


