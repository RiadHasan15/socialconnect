-- Idempotency keys table for preventing duplicate API requests
CREATE TABLE IF NOT EXISTS public.idempotency_keys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key VARCHAR(255) NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  method VARCHAR(10) NOT NULL,
  user_id UUID REFERENCES public.profiles(id),
  payload_hash VARCHAR(64),
  response_data JSONB,
  status_code INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Unique constraint on key + endpoint
  UNIQUE(key, endpoint)
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_lookup 
ON public.idempotency_keys(key, endpoint);

CREATE INDEX IF NOT EXISTS idx_idempotency_keys_user 
ON public.idempotency_keys(user_id);

CREATE INDEX IF NOT EXISTS idx_idempotency_keys_created_at 
ON public.idempotency_keys(created_at);

-- RLS policies
ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;

-- Service role can manage all idempotency keys (for API usage)
CREATE POLICY "Service role can manage idempotency keys" ON public.idempotency_keys
  FOR ALL USING (auth.role() = 'service_role');

-- Users can only see their own idempotency keys
CREATE POLICY "Users can read own idempotency keys" ON public.idempotency_keys
  FOR SELECT USING (auth.uid() = user_id);

-- Cleanup job: remove keys older than 24 hours
CREATE OR REPLACE FUNCTION public.cleanup_old_idempotency_keys()
RETURNS void AS $$
BEGIN
  DELETE FROM public.idempotency_keys 
  WHERE created_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execution to service role for scheduled cleanup
GRANT EXECUTE ON FUNCTION public.cleanup_old_idempotency_keys() TO service_role;

SELECT 'Idempotency keys table created' AS status;
