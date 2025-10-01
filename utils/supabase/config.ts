// Centralized Supabase environment configuration
// This ensures consistent environment variables across client and server

export const SUPABASE_CONFIG = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://kycpcmsfvawtvmtjseat.supabase.co',
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5Y3BjbXNmdmF3dHZtdGpzZWF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjQ4NzQwODIsImV4cCI6MjA0MDQ1MDA4Mn0.Q6vCidAMlT9q6mVbIvCbdN5F0htyTWCXilGPqjr7DRU',
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '',
};

// Validation function
export function validateSupabaseConfig(): void {
  const errors: string[] = [];
  
  if (!SUPABASE_CONFIG.url) {
    errors.push('NEXT_PUBLIC_SUPABASE_URL is required');
  }
  
  if (!SUPABASE_CONFIG.anonKey) {
    errors.push('NEXT_PUBLIC_SUPABASE_ANON_KEY is required');
  }
  
  if (errors.length > 0) {
    console.error('[SUPABASE CONFIG] Validation failed:', errors);
    console.error('[SUPABASE CONFIG] Available env vars:', {
      NODE_ENV: process.env.NODE_ENV,
      hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      hasServiceKey: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
    });
    throw new Error(`Supabase configuration invalid: ${errors.join(', ')}`);
  }
  
  console.log('[SUPABASE CONFIG] Configuration validated successfully');
}