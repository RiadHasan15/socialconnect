-- User permission change logging and content modification audit trails

-- Permission change logs (before/after snapshots)
CREATE TABLE IF NOT EXISTS public.permission_change_logs (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  actor_user_id uuid not null,
  target_user_id uuid not null,
  change_type text not null, -- e.g., role_update, plan_update, access_grant
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  signature text not null
);

CREATE INDEX IF NOT EXISTS permission_change_target_idx ON public.permission_change_logs(target_user_id);
CREATE INDEX IF NOT EXISTS permission_change_actor_idx ON public.permission_change_logs(actor_user_id);

ALTER TABLE public.permission_change_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.permission_change_logs FROM PUBLIC;
GRANT SELECT ON public.permission_change_logs TO authenticated;
GRANT INSERT, SELECT ON public.permission_change_logs TO service_role;

-- Content modification logs
CREATE TABLE IF NOT EXISTS public.content_mod_logs (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  actor_user_id uuid not null,
  content_type text not null, -- post, comment, message, profile, etc.
  content_id text not null,
  action text not null check (action in ('create','update','delete','restore','moderate')),
  before_state jsonb null,
  after_state jsonb null,
  reason text null
);

CREATE INDEX IF NOT EXISTS content_mod_actor_idx ON public.content_mod_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS content_mod_key_idx ON public.content_mod_logs(content_type, content_id);

ALTER TABLE public.content_mod_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_mod_logs FROM PUBLIC;
GRANT SELECT ON public.content_mod_logs TO authenticated;
GRANT INSERT, SELECT ON public.content_mod_logs TO service_role;

-- Simple security overview view for dashboards
CREATE OR REPLACE VIEW public.v_security_overview AS
SELECT
  (SELECT count(*) FROM public.security_events WHERE created_at > now() - interval '24 hours') AS events_24h,
  (SELECT count(*) FROM public.audit_logs WHERE created_at > now() - interval '24 hours') AS audit_24h,
  (SELECT count(*) FROM public.content_mod_logs WHERE occurred_at > now() - interval '24 hours') AS content_changes_24h,
  (SELECT count(*) FROM public.permission_change_logs WHERE occurred_at > now() - interval '24 hours') AS permission_changes_24h;

GRANT SELECT ON public.v_security_overview TO authenticated;


