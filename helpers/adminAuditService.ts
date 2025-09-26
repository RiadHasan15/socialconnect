import { supabaseServer } from './supabaseServer';

export type SecurityEventSeverity = 'low' | 'medium' | 'high' | 'critical';

export async function logSecurityEvent(params: {
  userId?: string | null;
  ip?: string | null;
  eventType: string;
  severity: SecurityEventSeverity;
  description: string;
  metadata?: Record<string, any>;
}) {
  if (!supabaseServer) return;
  await supabaseServer.from('security_events').insert({
    user_id: params.userId ?? null,
    ip: params.ip ?? null,
    event_type: params.eventType,
    severity: params.severity,
    description: params.description,
    metadata: params.metadata ?? {}
  });
}

export async function logDataAccess(params: {
  accessorUserId?: string | null;
  subjectUserId: string;
  resource: string;
  action: 'read' | 'export' | 'delete' | 'update';
  lawfulBasis?: string | null;
  purpose?: string | null;
  metadata?: Record<string, any>;
}) {
  if (!supabaseServer) return;
  await supabaseServer.from('data_access_logs').insert({
    accessor_user_id: params.accessorUserId ?? null,
    subject_user_id: params.subjectUserId,
    resource: params.resource,
    action: params.action,
    lawful_basis: params.lawfulBasis ?? null,
    purpose: params.purpose ?? null,
    metadata: params.metadata ?? {}
  });
}

export async function recordAdminAction(params: {
  actorAdminId: string;
  actionType: string;
  actionPayload: Record<string, any>;
  approvalsRequired?: number;
  notes?: string | null;
}) {
  if (!supabaseServer) throw new Error('Supabase not configured');
  const { computeHash } = await import('./hash');
  const actionHash = computeHash(params.actionType + '|' + JSON.stringify(params.actionPayload));

  const { data, error } = await supabaseServer
    .from('admin_actions')
    .insert({
      actor_admin_id: params.actorAdminId,
      action_type: params.actionType,
      action_payload: params.actionPayload,
      action_hash: actionHash,
      approvals_required: params.approvalsRequired ?? 2,
      notes: params.notes ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function approveAdminAction(params: {
  actionId: number;
  approverAdminId: string;
  decision: 'approve' | 'reject';
  signature: string;
}) {
  if (!supabaseServer) throw new Error('Supabase not configured');
  const { error } = await supabaseServer
    .from('admin_action_approvals')
    .insert({
      action_id: params.actionId,
      approver_admin_id: params.approverAdminId,
      decision: params.decision,
      signature: params.signature,
    });
  if (error) throw error;
}


