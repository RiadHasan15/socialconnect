-- Admin action approvals with digital signatures (hashes)

CREATE TABLE IF NOT EXISTS public.admin_actions (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  actor_admin_id uuid not null,
  action_type text not null,
  action_payload jsonb not null,
  action_hash text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','executed')),
  approvals_required integer not null default 2,
  notes text null
);

CREATE TABLE IF NOT EXISTS public.admin_action_approvals (
  id bigserial primary key,
  action_id bigint not null references public.admin_actions(id) on delete cascade,
  approver_admin_id uuid not null,
  approved_at timestamptz not null default now(),
  decision text not null check (decision in ('approve','reject')),
  signature text not null,
  UNIQUE(action_id, approver_admin_id)
);

-- Function to compute hash of payload (for signature integrity)
CREATE OR REPLACE FUNCTION public.compute_action_hash(p_action_type text, p_payload jsonb)
RETURNS text AS $$
DECLARE v bytea; BEGIN
  v := digest(p_action_type || '|' || coalesce(p_payload::text,''), 'sha256');
  RETURN encode(v, 'hex');
END; $$ LANGUAGE plpgsql IMMUTABLE;

-- View to see approval progress
CREATE OR REPLACE VIEW public.v_admin_action_status AS
SELECT a.id, a.created_at, a.actor_admin_id, a.action_type, a.status,
       a.approvals_required,
       COALESCE((SELECT count(*) FROM public.admin_action_approvals ap WHERE ap.action_id = a.id AND ap.decision='approve'),0) AS approvals_count,
       a.action_hash
FROM public.admin_actions a;

ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_action_approvals ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_actions, public.admin_action_approvals FROM PUBLIC;
GRANT SELECT ON public.admin_actions, public.admin_action_approvals, public.v_admin_action_status TO authenticated;
GRANT INSERT, UPDATE, SELECT ON public.admin_actions, public.admin_action_approvals TO service_role;


