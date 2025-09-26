import { supabaseServer } from '../supabaseServer';

export type LedgerType = 'payment_in' | 'coin_credit' | 'coin_debit' | 'commission' | 'refund' | 'chargeback' | 'payout_record';

export async function insertLedgerEntry(params: {
  user_id?: string;
  creator_id?: string;
  type: LedgerType;
  source: 'stripe' | 'paypal' | 'system';
  external_id?: string;
  amountMinor: number;
  currency: string;
  fx_rate?: number;
  reporting_amount_minor?: number;
  metadata?: Record<string, any>;
}) {
  if (!supabaseServer) throw new Error('Supabase server client not configured');

  const { data, error } = await supabaseServer
    .from('ledger_entries')
    .insert({
      user_id: params.user_id ?? null,
      creator_id: params.creator_id ?? null,
      type: params.type,
      source: params.source,
      external_id: params.external_id ?? null,
      amount: params.amountMinor,
      currency: params.currency,
      fx_rate: params.fx_rate ?? null,
      reporting_amount: params.reporting_amount_minor ?? null,
      metadata: params.metadata ?? {},
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function creditWallet(userId: string, amountCoins: number) {
  if (!supabaseServer) throw new Error('Supabase server client not configured');

  // Use atomic RPC
  const { data, error } = await supabaseServer
    .rpc('credit_coins', { p_user_id: userId, p_amount: amountCoins, p_reason: 'admin_credit', p_metadata: {} });
  if (error) throw error;
  const newBalance = Array.isArray(data) ? data[0]?.new_balance : data?.new_balance;
  return { newBalance };
}

export async function spendWallet(userId: string, amountCoins: number) {
  if (!supabaseServer) throw new Error('Supabase server client not configured');

  const { data, error } = await supabaseServer
    .rpc('spend_coins', { p_user_id: userId, p_amount: amountCoins, p_reason: 'spend', p_metadata: {} });
  if (error) throw error;
  const newBalance = Array.isArray(data) ? data[0]?.new_balance : data?.new_balance;
  return { newBalance };
}


