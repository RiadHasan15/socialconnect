import { supabaseServer } from './supabaseServer';
import { insertLedgerEntry } from './payments/ledger';

// Platform fee configuration - typically 5-15% of transaction
const PLATFORM_FEE_RATE = 0.10; // 10% commission
const MIN_FEE_AMOUNT = 1; // Minimum 1p fee
const MAX_FEE_AMOUNT = 500; // Maximum £5.00 fee

export interface SpendEvent {
  user_id: string;
  creator_id: string;
  amount_minor: number; // Amount user spent in minor units (pence)
  currency: string;
  type: 'tip' | 'subscription' | 'content_purchase' | 'message';
  external_id?: string;
  metadata?: Record<string, any>;
}

export interface CommissionCalculation {
  gross_amount: number;
  commission_amount: number;
  net_to_creator: number;
  commission_rate: number;
}

/**
 * Calculate platform commission for a spend event
 */
export function calculateCommission(amountMinor: number): CommissionCalculation {
  const grossAmount = amountMinor;
  let commissionAmount = Math.round(grossAmount * PLATFORM_FEE_RATE);
  
  // Apply min/max limits
  commissionAmount = Math.max(MIN_FEE_AMOUNT, commissionAmount);
  commissionAmount = Math.min(MAX_FEE_AMOUNT, commissionAmount);
  
  const netToCreator = grossAmount - commissionAmount;
  
  return {
    gross_amount: grossAmount,
    commission_amount: commissionAmount,
    net_to_creator: netToCreator,
    commission_rate: commissionAmount / grossAmount,
  };
}

/**
 * Process a spend event with commission calculation and ledger entries
 */
export async function processSpendEvent(event: SpendEvent): Promise<CommissionCalculation> {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  const commission = calculateCommission(event.amount_minor);
  
  // 1. Insert user spend (debit from user)
  await insertLedgerEntry({
    user_id: event.user_id,
    type: 'coin_debit',
    source: 'system',
    external_id: event.external_id,
    amountMinor: -event.amount_minor, // Negative for debit
    currency: event.currency,
    metadata: {
      ...event.metadata,
      spend_type: event.type,
      creator_id: event.creator_id,
    },
  });
  
  // 2. Insert platform commission
  await insertLedgerEntry({
    creator_id: event.creator_id,
    type: 'commission',
    source: 'system',
    external_id: event.external_id,
    amountMinor: commission.commission_amount,
    currency: event.currency,
    metadata: {
      ...event.metadata,
      spend_type: event.type,
      user_id: event.user_id,
      gross_amount: commission.gross_amount,
      commission_rate: commission.commission_rate,
    },
  });
  
  // 3. Credit net amount to creator balance
  const { error: balanceError } = await supabaseServer
    .from('creator_balances')
    .upsert({
      creator_id: event.creator_id,
      currency: event.currency,
    }, { onConflict: 'creator_id' });
  
  if (balanceError) throw balanceError;
  
  // Increment available balance
  const { error: updateError } = await supabaseServer
    .rpc('increment_creator_balance', {
      p_creator_id: event.creator_id,
      p_amount: commission.net_to_creator,
    });
  
  if (updateError) throw updateError;
  
  // 4. Insert creator credit entry
  await insertLedgerEntry({
    creator_id: event.creator_id,
    user_id: event.user_id,
    type: 'payment_in',
    source: 'system',
    external_id: event.external_id,
    amountMinor: commission.net_to_creator,
    currency: event.currency,
    metadata: {
      ...event.metadata,
      spend_type: event.type,
      gross_amount: commission.gross_amount,
      commission_amount: commission.commission_amount,
      net_amount: commission.net_to_creator,
    },
  });
  
  return commission;
}

/**
 * Get platform fee statistics
 */
export async function getPlatformFeeStats(startDate?: string, endDate?: string) {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  let query = supabaseServer
    .from('ledger_entries')
    .select('amount, currency, created_at')
    .eq('type', 'commission')
    .eq('source', 'system');
  
  if (startDate) query = query.gte('created_at', startDate);
  if (endDate) query = query.lte('created_at', endDate);
  
  const { data, error } = await query;
  if (error) throw error;
  
  const totalCommission = data?.reduce((sum, entry) => sum + entry.amount, 0) || 0;
  const transactionCount = data?.length || 0;
  const avgCommission = transactionCount > 0 ? totalCommission / transactionCount : 0;
  
  return {
    total_commission_minor: totalCommission,
    transaction_count: transactionCount,
    average_commission_minor: Math.round(avgCommission),
    commission_rate: PLATFORM_FEE_RATE,
  };
}

// PlatformFeeService class for easier usage
export class PlatformFeeService {
  static async calculateCommission(amountMinor: number): Promise<CommissionCalculation> {
    return calculateCommission(amountMinor);
  }

  static async processSpendEvent(event: SpendEvent): Promise<CommissionCalculation> {
    return processSpendEvent(event);
  }

  static async getPlatformFeeStats(startDate?: string, endDate?: string) {
    return getPlatformFeeStats(startDate, endDate);
  }
}