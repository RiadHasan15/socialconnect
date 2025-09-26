-- Audit Logging & Security Monitoring Schema and Functions

-- Tables
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  user_id uuid null,
  ip inet null,
  method text not null,
  path text not null,
  status integer not null,
  duration_ms integer not null,
  user_agent text null,
  request_body jsonb null,
  response_body jsonb null,
  metadata jsonb not null default '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS audit_logs_user_id_idx ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS audit_logs_path_idx ON public.audit_logs(path);
CREATE INDEX IF NOT EXISTS audit_logs_occurred_at_idx ON public.audit_logs(occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.security_events (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  user_id uuid null,
  ip inet null,
  event_type text not null,
  severity text not null check (severity in ('low','medium','high','critical')),
  description text not null,
  metadata jsonb not null default '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS security_events_user_id_idx ON public.security_events(user_id);
CREATE INDEX IF NOT EXISTS security_events_type_idx ON public.security_events(event_type);
CREATE INDEX IF NOT EXISTS security_events_occurred_at_idx ON public.security_events(occurred_at DESC);

-- Simple hash chain for integrity (blockchain-style)
CREATE TABLE IF NOT EXISTS public.audit_log_chain (
  id bigserial primary key,
  audit_log_id bigint not null references public.audit_logs(id) on delete cascade,
  prev_hash text null,
  curr_hash text not null
);

-- Function to append to the hash chain
CREATE OR REPLACE FUNCTION public.append_audit_hash(p_audit_log_id bigint)
RETURNS void AS $$
DECLARE
  v_prev text;
  v_payload text;
  v_hash bytea;
BEGIN
  SELECT curr_hash INTO v_prev
  FROM public.audit_log_chain
  ORDER BY id DESC
  LIMIT 1;

  SELECT concat_ws('|', al.id, al.occurred_at, al.user_id, al.ip, al.method, al.path, al.status, al.duration_ms)
  INTO v_payload
  FROM public.audit_logs al
  WHERE al.id = p_audit_log_id;

  v_payload := coalesce(v_prev, '') || '|' || coalesce(v_payload, '');
  v_hash := digest(v_payload, 'sha256');

  INSERT INTO public.audit_log_chain(audit_log_id, prev_hash, curr_hash)
  VALUES (p_audit_log_id, v_prev, encode(v_hash, 'hex'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-append hash entry
DROP TRIGGER IF EXISTS trg_audit_hash ON public.audit_logs;
CREATE TRIGGER trg_audit_hash
AFTER INSERT ON public.audit_logs
FOR EACH ROW
EXECUTE FUNCTION public.append_audit_hash(NEW.id);

-- RLS (read-only for authenticated, insert via service role only)
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_chain ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_logs_select ON public.audit_logs;
CREATE POLICY audit_logs_select ON public.audit_logs
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS security_events_select ON public.security_events;
CREATE POLICY security_events_select ON public.security_events
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS audit_log_chain_select ON public.audit_log_chain;
CREATE POLICY audit_log_chain_select ON public.audit_log_chain
FOR SELECT TO authenticated USING (true);

REVOKE ALL ON public.audit_logs FROM PUBLIC;
REVOKE ALL ON public.security_events FROM PUBLIC;
REVOKE ALL ON public.audit_log_chain FROM PUBLIC;

GRANT SELECT ON public.audit_logs, public.security_events, public.audit_log_chain TO authenticated;
GRANT INSERT, SELECT ON public.audit_logs, public.security_events TO service_role;


