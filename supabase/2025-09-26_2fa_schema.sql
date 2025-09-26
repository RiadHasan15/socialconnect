-- Two-Factor Authentication (2FA) Schema
-- TOTP-based 2FA with backup codes and admin enforcement

-- 2FA settings per user
CREATE TABLE IF NOT EXISTS public.user_2fa_settings (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_enabled boolean not null default false,
  totp_secret text null, -- encrypted TOTP secret
  backup_codes text[] null, -- hashed backup codes
  last_used_backup_code text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  UNIQUE(user_id)
);

-- 2FA verification attempts (for rate limiting and security)
CREATE TABLE IF NOT EXISTS public.twofa_attempts (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attempt_type text not null check (attempt_type in ('totp','backup_code','sms')),
  success boolean not null,
  ip_address inet null,
  user_agent text null,
  attempted_at timestamptz not null default now()
);

-- Trusted devices (remember device functionality)
CREATE TABLE IF NOT EXISTS public.trusted_devices (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_id text not null, -- hashed device fingerprint
  device_name text null,
  last_used timestamptz not null default now(),
  created_at timestamptz not null default now(),
  UNIQUE(user_id, device_id)
);

-- SMS 2FA (optional fallback)
CREATE TABLE IF NOT EXISTS public.sms_2fa_codes (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone_number text not null,
  code text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS user_2fa_settings_user_idx ON public.user_2fa_settings(user_id);
CREATE INDEX IF NOT EXISTS twofa_attempts_user_idx ON public.twofa_attempts(user_id, attempted_at);
CREATE INDEX IF NOT EXISTS trusted_devices_user_idx ON public.trusted_devices(user_id);
CREATE INDEX IF NOT EXISTS sms_2fa_codes_user_idx ON public.sms_2fa_codes(user_id, expires_at);

-- RLS Policies
ALTER TABLE public.user_2fa_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twofa_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trusted_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_2fa_codes ENABLE ROW LEVEL SECURITY;

-- Users can only see their own 2FA settings
CREATE POLICY "Users can view own 2FA settings" ON public.user_2fa_settings
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own 2FA settings" ON public.user_2fa_settings
FOR ALL USING (user_id = auth.uid());

-- Admins can view all 2FA settings
CREATE POLICY "Admins can view all 2FA settings" ON public.user_2fa_settings
FOR SELECT USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

-- Users can see their own attempts
CREATE POLICY "Users can view own 2FA attempts" ON public.twofa_attempts
FOR SELECT USING (user_id = auth.uid());

-- System can insert attempts
CREATE POLICY "System can insert 2FA attempts" ON public.twofa_attempts
FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Users can manage their own trusted devices
CREATE POLICY "Users can manage own trusted devices" ON public.trusted_devices
FOR ALL USING (user_id = auth.uid());

-- Users can manage their own SMS codes
CREATE POLICY "Users can manage own SMS codes" ON public.sms_2fa_codes
FOR ALL USING (user_id = auth.uid());

-- System can insert SMS codes
CREATE POLICY "System can insert SMS codes" ON public.sms_2fa_codes
FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Revoke public access
REVOKE ALL ON public.user_2fa_settings FROM PUBLIC;
REVOKE ALL ON public.twofa_attempts FROM PUBLIC;
REVOKE ALL ON public.trusted_devices FROM PUBLIC;
REVOKE ALL ON public.sms_2fa_codes FROM PUBLIC;

-- Grant appropriate permissions
GRANT SELECT, INSERT, UPDATE ON public.user_2fa_settings TO authenticated;
GRANT SELECT ON public.twofa_attempts TO authenticated;
GRANT ALL ON public.trusted_devices TO authenticated;
GRANT ALL ON public.sms_2fa_codes TO authenticated;

GRANT ALL ON public.user_2fa_settings, public.twofa_attempts, public.trusted_devices, public.sms_2fa_codes TO service_role;

-- Function to check if user has 2FA enabled
CREATE OR REPLACE FUNCTION public.user_has_2fa_enabled(p_user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 FROM public.user_2fa_settings 
    WHERE user_id = p_user_id AND is_enabled = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to enforce admin 2FA requirement
CREATE OR REPLACE FUNCTION public.enforce_admin_2fa()
RETURNS trigger AS $$
BEGIN
  -- If user is being made admin, ensure they have 2FA enabled
  IF NEW.is_admin = true AND OLD.is_admin = false THEN
    IF NOT public.user_has_2fa_enabled(NEW.id) THEN
      RAISE EXCEPTION 'Admin users must have 2FA enabled';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to enforce admin 2FA
DROP TRIGGER IF EXISTS enforce_admin_2fa_trigger ON public.profiles;
CREATE TRIGGER enforce_admin_2fa_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_admin_2fa();

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.user_has_2fa_enabled(uuid) TO authenticated, service_role;
