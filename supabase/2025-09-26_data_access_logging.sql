-- GDPR data access logging

CREATE TABLE IF NOT EXISTS public.data_access_logs (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  accessor_user_id uuid null,
  subject_user_id uuid not null,
  resource text not null,
  action text not null check (action in ('read','export','delete','update')),
  lawful_basis text null,
  purpose text null,
  metadata jsonb not null default '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS data_access_subject_idx ON public.data_access_logs(subject_user_id);
CREATE INDEX IF NOT EXISTS data_access_accessor_idx ON public.data_access_logs(accessor_user_id);

ALTER TABLE public.data_access_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS data_access_select ON public.data_access_logs;
CREATE POLICY data_access_select ON public.data_access_logs
FOR SELECT TO authenticated USING (
  accessor_user_id = auth.uid() OR -- user sees their own accesses
  subject_user_id = auth.uid() OR  -- user sees accesses on their data
  EXISTS(SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND coalesce(p.is_admin, false) = true)
);

REVOKE ALL ON public.data_access_logs FROM PUBLIC;
GRANT SELECT ON public.data_access_logs TO authenticated;
GRANT INSERT, SELECT ON public.data_access_logs TO service_role;


