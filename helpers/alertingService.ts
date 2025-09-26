import { logSecurityEvent } from './adminAuditService';

export async function sendSecurityAlert(params: {
  title: string;
  message: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  userId?: string | null;
  ip?: string | null;
  metadata?: Record<string, any>;
}) {
  // Placeholder: integrate with email/SMS/Slack/Webhook
  console.warn(`[SECURITY ALERT] ${params.severity ?? 'medium'} - ${params.title}: ${params.message}`);
  await logSecurityEvent({
    userId: params.userId ?? null,
    ip: params.ip ?? null,
    eventType: 'security_alert',
    severity: params.severity ?? 'medium',
    description: params.title,
    metadata: params.metadata ?? {}
  });
}


