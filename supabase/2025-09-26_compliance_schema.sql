-- Security Compliance & Standards Schema

-- GDPR compliance tables
CREATE TABLE IF NOT EXISTS public.gdpr_requests (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('data_export', 'data_deletion', 'data_portability', 'consent_withdrawal')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  requested_at timestamptz not null default now(),
  completed_at timestamptz null,
  data jsonb null,
  error text null
);

CREATE TABLE IF NOT EXISTS public.user_consents (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null,
  granted boolean not null,
  granted_at timestamptz null,
  withdrawn_at timestamptz null,
  purpose text not null,
  legal_basis text not null,
  version text not null default '1.0',
  created_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.gdpr_deletion_logs (
  id bigserial primary key,
  user_id uuid not null,
  deleted_at timestamptz not null default now(),
  tables_affected text[] not null
);

-- CCPA compliance tables
CREATE TABLE IF NOT EXISTS public.ccpa_requests (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('know', 'delete', 'opt_out', 'non_discrimination')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  requested_at timestamptz not null default now(),
  completed_at timestamptz null,
  data jsonb null,
  error text null
);

CREATE TABLE IF NOT EXISTS public.ccpa_opt_outs (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  opted_out boolean not null default false,
  opted_out_at timestamptz null,
  opt_out_type text not null default 'sale_of_personal_information',
  created_at timestamptz not null default now(),
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS public.ccpa_deletion_logs (
  id bigserial primary key,
  user_id uuid not null,
  deleted_at timestamptz not null default now(),
  tables_affected text[] not null
);

CREATE TABLE IF NOT EXISTS public.ccpa_non_discrimination_logs (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  timestamp timestamptz not null default now(),
  note text null
);

-- PCI DSS compliance tables
CREATE TABLE IF NOT EXISTS public.encrypted_payment_data (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  encrypted_card_number text not null,
  encrypted_expiry_date text not null,
  encrypted_cvv text not null,
  encrypted_cardholder_name text not null,
  key_id text not null,
  last_four text not null,
  card_type text not null,
  issuer text null,
  created_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.payment_tokens (
  id bigserial primary key,
  token text not null unique,
  last_four text not null,
  card_type text not null,
  expiry_month text not null,
  expiry_year text not null,
  created_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.pci_assessments (
  id uuid primary key,
  assessment_date timestamptz not null default now(),
  assessor text not null,
  scope text[] not null,
  findings jsonb not null,
  overall_score decimal(5,2) not null,
  status text not null check (status in ('compliant', 'non_compliant', 'needs_improvement'))
);

-- Data retention tables
CREATE TABLE IF NOT EXISTS public.data_retention_policies (
  id text primary key,
  data_type text not null unique,
  retention_period integer not null, -- in days
  legal_basis text not null,
  auto_delete boolean not null default false,
  archive_before_delete boolean not null default true,
  created_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.archived_data (
  id bigserial primary key,
  data_type text not null,
  record_id text not null,
  data jsonb not null,
  archived_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.data_retention_logs (
  id uuid primary key,
  data_type text not null,
  record_id text not null,
  action text not null check (action in ('archived', 'deleted', 'retained')),
  reason text not null,
  executed_at timestamptz not null default now()
);

-- Security incident response
CREATE TABLE IF NOT EXISTS public.security_incidents (
  id uuid primary key,
  incident_type text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  description text not null,
  affected_users integer not null default 0,
  discovered_at timestamptz not null default now(),
  resolved_at timestamptz null,
  status text not null default 'open' check (status in ('open', 'investigating', 'contained', 'resolved', 'closed')),
  remediation_steps text[] null,
  lessons_learned text null
);

-- Vulnerability management
CREATE TABLE IF NOT EXISTS public.security_vulnerabilities (
  id uuid primary key,
  cve_id text null,
  title text not null,
  description text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  affected_components text[] not null,
  discovered_at timestamptz not null default now(),
  patched_at timestamptz null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'patched', 'verified', 'closed'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS gdpr_requests_user_idx ON public.gdpr_requests(user_id);
CREATE INDEX IF NOT EXISTS gdpr_requests_status_idx ON public.gdpr_requests(status);
CREATE INDEX IF NOT EXISTS user_consents_user_idx ON public.user_consents(user_id);
CREATE INDEX IF NOT EXISTS user_consents_type_idx ON public.user_consents(consent_type);
CREATE INDEX IF NOT EXISTS ccpa_requests_user_idx ON public.ccpa_requests(user_id);
CREATE INDEX IF NOT EXISTS ccpa_opt_outs_user_idx ON public.ccpa_opt_outs(user_id);
CREATE INDEX IF NOT EXISTS encrypted_payment_data_user_idx ON public.encrypted_payment_data(user_id);
CREATE INDEX IF NOT EXISTS payment_tokens_token_idx ON public.payment_tokens(token);
CREATE INDEX IF NOT EXISTS pci_assessments_date_idx ON public.pci_assessments(assessment_date);
CREATE INDEX IF NOT EXISTS data_retention_policies_type_idx ON public.data_retention_policies(data_type);
CREATE INDEX IF NOT EXISTS archived_data_type_idx ON public.archived_data(data_type);
CREATE INDEX IF NOT EXISTS data_retention_logs_type_idx ON public.data_retention_logs(data_type);
CREATE INDEX IF NOT EXISTS security_incidents_severity_idx ON public.security_incidents(severity);
CREATE INDEX IF NOT EXISTS security_vulnerabilities_severity_idx ON public.security_vulnerabilities(severity);

-- RLS Policies
ALTER TABLE public.gdpr_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ccpa_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ccpa_opt_outs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encrypted_payment_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archived_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_retention_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_vulnerabilities ENABLE ROW LEVEL SECURITY;

-- Users can only see their own GDPR requests
CREATE POLICY "Users can view own GDPR requests" ON public.gdpr_requests
FOR SELECT USING (user_id = auth.uid());

-- Users can only see their own consents
CREATE POLICY "Users can view own consents" ON public.user_consents
FOR SELECT USING (user_id = auth.uid());

-- Users can only see their own CCPA requests
CREATE POLICY "Users can view own CCPA requests" ON public.ccpa_requests
FOR SELECT USING (user_id = auth.uid());

-- Users can only see their own opt-outs
CREATE POLICY "Users can view own opt-outs" ON public.ccpa_opt_outs
FOR SELECT USING (user_id = auth.uid());

-- Users can only see their own payment data
CREATE POLICY "Users can view own payment data" ON public.encrypted_payment_data
FOR SELECT USING (user_id = auth.uid());

-- System can manage all compliance data
CREATE POLICY "System can manage GDPR data" ON public.gdpr_requests
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage consent data" ON public.user_consents
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage CCPA data" ON public.ccpa_requests
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage opt-outs" ON public.ccpa_opt_outs
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage payment data" ON public.encrypted_payment_data
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage retention policies" ON public.data_retention_policies
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage archived data" ON public.archived_data
FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "System can manage retention logs" ON public.data_retention_logs
FOR ALL USING (auth.role() = 'service_role');

-- Admins can view security incidents and vulnerabilities
CREATE POLICY "Admins can view security incidents" ON public.security_incidents
FOR SELECT USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can view vulnerabilities" ON public.security_vulnerabilities
FOR SELECT USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

-- Revoke public access
REVOKE ALL ON public.gdpr_requests FROM PUBLIC;
REVOKE ALL ON public.user_consents FROM PUBLIC;
REVOKE ALL ON public.ccpa_requests FROM PUBLIC;
REVOKE ALL ON public.ccpa_opt_outs FROM PUBLIC;
REVOKE ALL ON public.encrypted_payment_data FROM PUBLIC;
REVOKE ALL ON public.payment_tokens FROM PUBLIC;
REVOKE ALL ON public.data_retention_policies FROM PUBLIC;
REVOKE ALL ON public.archived_data FROM PUBLIC;
REVOKE ALL ON public.data_retention_logs FROM PUBLIC;
REVOKE ALL ON public.security_incidents FROM PUBLIC;
REVOKE ALL ON public.security_vulnerabilities FROM PUBLIC;

-- Grant appropriate permissions
GRANT SELECT ON public.gdpr_requests, public.user_consents, public.ccpa_requests, public.ccpa_opt_outs, public.encrypted_payment_data TO authenticated;
GRANT SELECT ON public.security_incidents, public.security_vulnerabilities TO authenticated;
GRANT ALL ON public.data_retention_policies, public.archived_data, public.data_retention_logs TO service_role;
GRANT ALL ON public.payment_tokens, public.pci_assessments TO service_role;

-- Functions for compliance automation
CREATE OR REPLACE FUNCTION public.process_gdpr_requests()
RETURNS void AS $$
BEGIN
  -- This function would be called by a scheduled job to process pending GDPR requests
  -- Implementation would call the GDPR compliance service
  RAISE NOTICE 'GDPR request processing function called';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.process_ccpa_requests()
RETURNS void AS $$
BEGIN
  -- This function would be called by a scheduled job to process pending CCPA requests
  -- Implementation would call the CCPA compliance service
  RAISE NOTICE 'CCPA request processing function called';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.run_data_retention_cleanup()
RETURNS void AS $$
BEGIN
  -- This function would be called by a scheduled job to clean up expired data
  -- Implementation would call the data retention service
  RAISE NOTICE 'Data retention cleanup function called';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.process_gdpr_requests() TO service_role;
GRANT EXECUTE ON FUNCTION public.process_ccpa_requests() TO service_role;
GRANT EXECUTE ON FUNCTION public.run_data_retention_cleanup() TO service_role;
