-- Additional 2FA schema for recovery, WebAuthn, and badges

-- Recovery tokens for 2FA bypass
CREATE TABLE IF NOT EXISTS public.twofa_recovery_tokens (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null, -- hashed token
  reason text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  used_at timestamptz null,
  created_at timestamptz not null default now()
);

-- WebAuthn/FIDO2 credentials
CREATE TABLE IF NOT EXISTS public.webauthn_credentials (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  credential_id text not null,
  public_key text not null,
  counter bigint not null default 0,
  device_type text not null check (device_type in ('cross-platform', 'platform')),
  transports text[] null,
  name text not null,
  active boolean not null default true,
  last_used timestamptz null,
  created_at timestamptz not null default now(),
  UNIQUE(user_id, credential_id)
);

-- Security badges
CREATE TABLE IF NOT EXISTS public.user_security_badges (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null,
  earned_at timestamptz not null default now(),
  UNIQUE(user_id, badge_id)
);

-- Security audit checklist
CREATE TABLE IF NOT EXISTS public.user_security_audits (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz null,
  audit_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  UNIQUE(user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS twofa_recovery_tokens_user_idx ON public.twofa_recovery_tokens(user_id, expires_at);
CREATE INDEX IF NOT EXISTS webauthn_credentials_user_idx ON public.webauthn_credentials(user_id, active);
CREATE INDEX IF NOT EXISTS user_security_badges_user_idx ON public.user_security_badges(user_id);
CREATE INDEX IF NOT EXISTS user_security_audits_user_idx ON public.user_security_audits(user_id);

-- RLS Policies
ALTER TABLE public.twofa_recovery_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webauthn_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_security_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_security_audits ENABLE ROW LEVEL SECURITY;

-- Users can only see their own recovery tokens
CREATE POLICY "Users can view own recovery tokens" ON public.twofa_recovery_tokens
FOR SELECT USING (user_id = auth.uid());

-- System can manage recovery tokens
CREATE POLICY "System can manage recovery tokens" ON public.twofa_recovery_tokens
FOR ALL USING (auth.role() = 'service_role');

-- Users can manage their own WebAuthn credentials
CREATE POLICY "Users can manage own WebAuthn credentials" ON public.webauthn_credentials
FOR ALL USING (user_id = auth.uid());

-- Users can view their own security badges
CREATE POLICY "Users can view own security badges" ON public.user_security_badges
FOR SELECT USING (user_id = auth.uid());

-- System can manage security badges
CREATE POLICY "System can manage security badges" ON public.user_security_badges
FOR ALL USING (auth.role() = 'service_role');

-- Users can manage their own security audits
CREATE POLICY "Users can manage own security audits" ON public.user_security_audits
FOR ALL USING (user_id = auth.uid());

-- Revoke public access
REVOKE ALL ON public.twofa_recovery_tokens FROM PUBLIC;
REVOKE ALL ON public.webauthn_credentials FROM PUBLIC;
REVOKE ALL ON public.user_security_badges FROM PUBLIC;
REVOKE ALL ON public.user_security_audits FROM PUBLIC;

-- Grant appropriate permissions
GRANT SELECT ON public.twofa_recovery_tokens TO authenticated;
GRANT ALL ON public.webauthn_credentials TO authenticated;
GRANT SELECT ON public.user_security_badges TO authenticated;
GRANT ALL ON public.user_security_audits TO authenticated;

GRANT ALL ON public.twofa_recovery_tokens, public.webauthn_credentials, public.user_security_badges, public.user_security_audits TO service_role;
