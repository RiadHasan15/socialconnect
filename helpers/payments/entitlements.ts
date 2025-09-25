import { supabaseServer } from '../supabaseServer';

export async function activateEntitlement(params: {
  user_id: string;
  creator_id: string;
  plan_id?: string;
  start_at?: string;
  end_at?: string | null;
  last_invoice_id?: string | null;
}) {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  const { error } = await supabaseServer
    .from('entitlements')
    .upsert({
      user_id: params.user_id,
      creator_id: params.creator_id,
      plan_id: params.plan_id ?? null,
      status: 'active',
      start_at: params.start_at ?? new Date().toISOString(),
      end_at: params.end_at ?? null,
      last_invoice_id: params.last_invoice_id ?? null,
    });
  if (error) throw error;
}

export async function revokeEntitlement(params: {
  user_id: string;
  creator_id: string;
  status?: 'canceled' | 'expired' | 'past_due';
  end_at?: string;
  last_invoice_id?: string | null;
}) {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  const { error } = await supabaseServer
    .from('entitlements')
    .update({
      status: params.status ?? 'canceled',
      end_at: params.end_at ?? new Date().toISOString(),
      last_invoice_id: params.last_invoice_id ?? null,
    })
    .eq('user_id', params.user_id)
    .eq('creator_id', params.creator_id);
  if (error) throw error;
}


