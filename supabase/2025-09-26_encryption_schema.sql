-- Data Encryption & Privacy Protection Schema

-- User message keys for end-to-end encryption
CREATE TABLE IF NOT EXISTS public.user_message_keys (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  public_key text not null,
  private_key text not null, -- encrypted with user's master key
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  UNIQUE(user_id)
);

-- Encrypted messages
CREATE TABLE IF NOT EXISTS public.encrypted_messages (
  id bigserial primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  encrypted_content text not null,
  sender_key_id text not null,
  recipient_key_id text not null,
  created_at timestamptz not null default now()
);

-- Secure sessions with encrypted tokens
CREATE TABLE IF NOT EXISTS public.secure_sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  encrypted_token text not null,
  expires_at timestamptz not null,
  device_info text not null,
  ip_address inet not null,
  created_at timestamptz not null default now(),
  last_used timestamptz not null default now()
);

-- Encrypted file storage
CREATE TABLE IF NOT EXISTS public.encrypted_files (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_type text not null,
  file_size bigint not null,
  encrypted_content bytea not null,
  encryption_key text not null, -- encrypted with user's key
  iv text not null,
  tag text not null,
  created_at timestamptz not null default now()
);

-- Field-level encryption metadata
CREATE TABLE IF NOT EXISTS public.encrypted_fields (
  id bigserial primary key,
  table_name text not null,
  record_id text not null,
  field_name text not null,
  encrypted_value text not null,
  encryption_key_id text not null,
  created_at timestamptz not null default now(),
  UNIQUE(table_name, record_id, field_name)
);

-- PII detection logs
CREATE TABLE IF NOT EXISTS public.pii_detection_logs (
  id bigserial primary key,
  user_id uuid null references public.profiles(id) on delete set null,
  content_type text not null, -- 'message', 'post', 'comment', etc.
  content_id text not null,
  detected_types text[] not null,
  confidence_score decimal(3,2) not null,
  action_taken text not null, -- 'encrypted', 'masked', 'blocked', 'allowed'
  created_at timestamptz not null default now()
);

-- Encryption key management
CREATE TABLE IF NOT EXISTS public.encryption_keys (
  id bigserial primary key,
  key_id text not null unique,
  key_type text not null, -- 'user_master', 'file', 'field', 'session'
  encrypted_key text not null,
  key_version integer not null default 1,
  created_at timestamptz not null default now(),
  expires_at timestamptz null,
  active boolean not null default true
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS user_message_keys_user_idx ON public.user_message_keys(user_id);
CREATE INDEX IF NOT EXISTS encrypted_messages_sender_idx ON public.encrypted_messages(sender_id);
CREATE INDEX IF NOT EXISTS encrypted_messages_recipient_idx ON public.encrypted_messages(recipient_id);
CREATE INDEX IF NOT EXISTS secure_sessions_user_idx ON public.secure_sessions(user_id);
CREATE INDEX IF NOT EXISTS secure_sessions_expires_idx ON public.secure_sessions(expires_at);
CREATE INDEX IF NOT EXISTS encrypted_files_user_idx ON public.encrypted_files(user_id);
CREATE INDEX IF NOT EXISTS encrypted_fields_table_record_idx ON public.encrypted_fields(table_name, record_id);
CREATE INDEX IF NOT EXISTS pii_detection_logs_user_idx ON public.pii_detection_logs(user_id);
CREATE INDEX IF NOT EXISTS pii_detection_logs_content_idx ON public.pii_detection_logs(content_type, content_id);
CREATE INDEX IF NOT EXISTS encryption_keys_key_id_idx ON public.encryption_keys(key_id);
CREATE INDEX IF NOT EXISTS encryption_keys_type_idx ON public.encryption_keys(key_type);

-- RLS Policies
ALTER TABLE public.user_message_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encrypted_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secure_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encrypted_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encrypted_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pii_detection_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encryption_keys ENABLE ROW LEVEL SECURITY;

-- Users can only access their own message keys
CREATE POLICY "Users can manage own message keys" ON public.user_message_keys
FOR ALL USING (user_id = auth.uid());

-- Users can only see messages they sent or received
CREATE POLICY "Users can view own messages" ON public.encrypted_messages
FOR SELECT USING (sender_id = auth.uid() OR recipient_id = auth.uid());

-- Users can only send messages
CREATE POLICY "Users can send messages" ON public.encrypted_messages
FOR INSERT WITH CHECK (sender_id = auth.uid());

-- Users can only access their own sessions
CREATE POLICY "Users can manage own sessions" ON public.secure_sessions
FOR ALL USING (user_id = auth.uid());

-- Users can only access their own files
CREATE POLICY "Users can manage own files" ON public.encrypted_files
FOR ALL USING (user_id = auth.uid());

-- Users can only access their own encrypted fields
CREATE POLICY "Users can manage own encrypted fields" ON public.encrypted_fields
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND (table_name = 'profiles' AND record_id = auth.uid()::text)
  )
);

-- Users can only see their own PII detection logs
CREATE POLICY "Users can view own PII logs" ON public.pii_detection_logs
FOR SELECT USING (user_id = auth.uid());

-- System can manage encryption keys
CREATE POLICY "System can manage encryption keys" ON public.encryption_keys
FOR ALL USING (auth.role() = 'service_role');

-- Revoke public access
REVOKE ALL ON public.user_message_keys FROM PUBLIC;
REVOKE ALL ON public.encrypted_messages FROM PUBLIC;
REVOKE ALL ON public.secure_sessions FROM PUBLIC;
REVOKE ALL ON public.encrypted_files FROM PUBLIC;
REVOKE ALL ON public.encrypted_fields FROM PUBLIC;
REVOKE ALL ON public.pii_detection_logs FROM PUBLIC;
REVOKE ALL ON public.encryption_keys FROM PUBLIC;

-- Grant appropriate permissions
GRANT ALL ON public.user_message_keys TO authenticated;
GRANT ALL ON public.encrypted_messages TO authenticated;
GRANT ALL ON public.secure_sessions TO authenticated;
GRANT ALL ON public.encrypted_files TO authenticated;
GRANT ALL ON public.encrypted_fields TO authenticated;
GRANT SELECT ON public.pii_detection_logs TO authenticated;
GRANT ALL ON public.encryption_keys TO service_role;

-- Function to automatically encrypt sensitive fields
CREATE OR REPLACE FUNCTION public.auto_encrypt_sensitive_fields()
RETURNS trigger AS $$
BEGIN
  -- This function would be called by triggers to automatically encrypt sensitive fields
  -- Implementation depends on specific field requirements
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up expired encryption keys
CREATE OR REPLACE FUNCTION public.cleanup_expired_keys()
RETURNS void AS $$
BEGIN
  DELETE FROM public.encryption_keys 
  WHERE expires_at IS NOT NULL 
  AND expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.auto_encrypt_sensitive_fields() TO service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_keys() TO service_role;
