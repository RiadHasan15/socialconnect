import { supabaseServer } from './supabaseServer';

// Default fallback rules if database is unavailable
const FALLBACK_FRAUD_RULES = {
  HIGH_RISK_COUNTRIES: ['XX', 'YY'], // ISO country codes
  VELOCITY_LIMITS: {
    COINS_PER_HOUR: 10000,
    COINS_PER_DAY: 50000,
    TRANSACTIONS_PER_HOUR: 10,
    TRANSACTIONS_PER_DAY: 50,
  },
  LARGE_TRANSACTION: 5000, // coins
  SUSPICIOUS_AMOUNT: 10000, // coins
  HOLD_PERIODS: {
    LOW_RISK: 0, // No hold
    MEDIUM_RISK: 24, // 24 hours
    HIGH_RISK: 72, // 72 hours
  },
};

export type RiskLevel = 'low' | 'medium' | 'high';

export interface FraudCheck {
  user_id: string;
  amount_coins: number;
  ip_address?: string;
  country_code?: string;
  payment_method?: string;
  metadata?: Record<string, any>;
}

export interface FraudResult {
  risk_level: RiskLevel;
  risk_score: number;
  hold_required: boolean;
  hold_until?: string;
  reasons: string[];
  metadata: Record<string, any>;
}

/**
 * Load fraud rules from database
 */
async function loadFraudRules(): Promise<any> {
  if (!supabaseServer) return FALLBACK_FRAUD_RULES;
  
  try {
    // Load country blocklist
    const { data: countryRules } = await supabaseServer.rpc('get_fraud_rules', { p_rule_type: 'country_blocklist' });
    const countries = countryRules?.[0]?.rule_value?.countries || FALLBACK_FRAUD_RULES.HIGH_RISK_COUNTRIES;
    
    // Load velocity limits
    const { data: velocityRules } = await supabaseServer.rpc('get_fraud_rules', { p_rule_type: 'velocity_limit' });
    const hourlyRule = velocityRules?.find(r => r.rule_name.includes('Hourly'));
    const dailyRule = velocityRules?.find(r => r.rule_name.includes('Daily'));
    
    // Load amount thresholds
    const { data: amountRules } = await supabaseServer.rpc('get_fraud_rules', { p_rule_type: 'amount_threshold' });
    const largeRule = amountRules?.find(r => r.rule_name.includes('Large'));
    const suspiciousRule = amountRules?.find(r => r.rule_name.includes('Suspicious'));
    
    return {
      HIGH_RISK_COUNTRIES: countries,
      VELOCITY_LIMITS: {
        COINS_PER_HOUR: hourlyRule?.rule_value?.coins_per_hour || FALLBACK_FRAUD_RULES.VELOCITY_LIMITS.COINS_PER_HOUR,
        COINS_PER_DAY: dailyRule?.rule_value?.coins_per_day || FALLBACK_FRAUD_RULES.VELOCITY_LIMITS.COINS_PER_DAY,
        TRANSACTIONS_PER_HOUR: hourlyRule?.rule_value?.transactions_per_hour || FALLBACK_FRAUD_RULES.VELOCITY_LIMITS.TRANSACTIONS_PER_HOUR,
        TRANSACTIONS_PER_DAY: dailyRule?.rule_value?.transactions_per_day || FALLBACK_FRAUD_RULES.VELOCITY_LIMITS.TRANSACTIONS_PER_DAY,
      },
      LARGE_TRANSACTION: largeRule?.rule_value?.coins || FALLBACK_FRAUD_RULES.LARGE_TRANSACTION,
      SUSPICIOUS_AMOUNT: suspiciousRule?.rule_value?.coins || FALLBACK_FRAUD_RULES.SUSPICIOUS_AMOUNT,
      HOLD_PERIODS: FALLBACK_FRAUD_RULES.HOLD_PERIODS,
    };
  } catch (error) {
    console.error('Failed to load fraud rules from database:', error);
    return FALLBACK_FRAUD_RULES;
  }
}

/**
 * Assess fraud risk for a coin credit event
 */
export async function assessFraudRisk(check: FraudCheck): Promise<FraudResult> {
  const reasons: string[] = [];
  const triggeredRules: string[] = [];
  let riskScore = 0;
  
  // Load current fraud rules
  const rules = await loadFraudRules();
  
  // 1. Check country risk
  if (check.country_code && rules.HIGH_RISK_COUNTRIES.includes(check.country_code)) {
    const reason = `High-risk country: ${check.country_code}`;
    reasons.push(reason);
    triggeredRules.push('country_blocklist');
    riskScore += 30;
  }
  
  // 2. Check amount thresholds
  if (check.amount_coins >= rules.SUSPICIOUS_AMOUNT) {
    const reason = `Suspicious amount: ${check.amount_coins} coins`;
    reasons.push(reason);
    triggeredRules.push('suspicious_amount');
    riskScore += 40;
  } else if (check.amount_coins >= rules.LARGE_TRANSACTION) {
    const reason = `Large transaction: ${check.amount_coins} coins`;
    reasons.push(reason);
    triggeredRules.push('large_transaction');
    riskScore += 20;
  }
  
  // 3. Check velocity (recent transactions)
  const velocityRisk = await checkVelocityRisk(check.user_id);
  if (velocityRisk.risk_score > 0) {
    reasons.push(...velocityRisk.reasons);
    riskScore += velocityRisk.risk_score;
  }
  
  // 4. Check user history
  const historyRisk = await checkUserHistory(check.user_id);
  if (historyRisk.risk_score > 0) {
    reasons.push(...historyRisk.reasons);
    riskScore += historyRisk.risk_score;
  }
  
  // Determine risk level
  let riskLevel: RiskLevel = 'low';
  let holdRequired = false;
  let holdUntil: string | undefined;
  
  if (riskScore >= 70) {
    riskLevel = 'high';
    holdRequired = true;
    holdUntil = new Date(Date.now() + rules.HOLD_PERIODS.HIGH_RISK * 60 * 60 * 1000).toISOString();
  } else if (riskScore >= 40) {
    riskLevel = 'medium';
    holdRequired = true;
    holdUntil = new Date(Date.now() + rules.HOLD_PERIODS.MEDIUM_RISK * 60 * 60 * 1000).toISOString();
  }
  
  // Log fraud event if risk detected
  if (riskScore > 0 && supabaseServer && triggeredRules.length > 0) {
    try {
      await supabaseServer.rpc('log_fraud_event', {
        p_user_id: check.user_id,
        p_event_type: riskLevel === 'high' ? 'high_risk_transaction' : 'medium_risk_transaction',
        p_risk_score: riskScore,
        p_triggered_rules: triggeredRules,
        p_country_code: check.country_code,
        p_metadata: {
          amount_coins: check.amount_coins,
          payment_method: check.payment_method,
          hold_required: holdRequired,
          hold_until: holdUntil,
          ...check.metadata,
        },
      });
    } catch (error) {
      console.error('Failed to log fraud event:', error);
    }
  }
  
  return {
    risk_level: riskLevel,
    risk_score: riskScore,
    hold_required: holdRequired,
    hold_until: holdUntil,
    reasons,
    metadata: {
      country_code: check.country_code,
      ip_address: check.ip_address,
      payment_method: check.payment_method,
      amount_coins: check.amount_coins,
      triggered_rules: triggeredRules,
      ...check.metadata,
    },
  };
}

/**
 * Check velocity-based risk (too many transactions in short time)
 */
async function checkVelocityRisk(userId: string): Promise<{ risk_score: number; reasons: string[] }> {
  if (!supabaseServer) return { risk_score: 0, reasons: [] };
  
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  
  const reasons: string[] = [];
  let riskScore = 0;
  
  try {
    const FRAUD_RULES = await loadFraudRules();
    // Check coins credited in last hour
    const { data: hourlyCoins } = await supabaseServer
      .from('ledger_entries')
      .select('metadata')
      .eq('user_id', userId)
      .eq('type', 'coin_credit')
      .gte('created_at', oneHourAgo);
    
    const coinsLastHour = hourlyCoins?.reduce((sum, entry) => {
      const coins = parseInt(entry.metadata?.coins || '0', 10);
      return sum + coins;
    }, 0) || 0;
    
    if (coinsLastHour > FRAUD_RULES.VELOCITY_LIMITS.COINS_PER_HOUR) {
      reasons.push(`High velocity: ${coinsLastHour} coins in last hour`);
      riskScore += 25;
    }
    
    // Check daily limits
    const { data: dailyCoins } = await supabaseServer
      .from('ledger_entries')
      .select('metadata')
      .eq('user_id', userId)
      .eq('type', 'coin_credit')
      .gte('created_at', oneDayAgo);
    
    const coinsLastDay = dailyCoins?.reduce((sum, entry) => {
      const coins = parseInt(entry.metadata?.coins || '0', 10);
      return sum + coins;
    }, 0) || 0;
    
    if (coinsLastDay > FRAUD_RULES.VELOCITY_LIMITS.COINS_PER_DAY) {
      reasons.push(`Daily limit exceeded: ${coinsLastDay} coins in last 24h`);
      riskScore += 30;
    }
    
    // Check transaction frequency
    const transactionsLastHour = hourlyCoins?.length || 0;
    if (transactionsLastHour > FRAUD_RULES.VELOCITY_LIMITS.TRANSACTIONS_PER_HOUR) {
      reasons.push(`High frequency: ${transactionsLastHour} transactions in last hour`);
      riskScore += 20;
    }
    
  } catch (error) {
    console.error('Error checking velocity risk:', error);
  }
  
  return { risk_score: riskScore, reasons };
}

/**
 * Check user history for fraud indicators
 */
async function checkUserHistory(userId: string): Promise<{ risk_score: number; reasons: string[] }> {
  if (!supabaseServer) return { risk_score: 0, reasons: [] };
  
  const reasons: string[] = [];
  let riskScore = 0;
  
  try {
    // Check for previous chargebacks/disputes
    const { data: disputes } = await supabaseServer
      .from('ledger_entries')
      .select('amount')
      .eq('user_id', userId)
      .eq('type', 'chargeback');
    
    if (disputes && disputes.length > 0) {
      reasons.push(`Previous disputes: ${disputes.length} chargebacks`);
      riskScore += disputes.length * 15; // 15 points per dispute
    }
    
    // Check refund rate
    const { data: refunds } = await supabaseServer
      .from('ledger_entries')
      .select('amount')
      .eq('user_id', userId)
      .eq('type', 'refund');
    
    if (refunds && refunds.length > 2) {
      reasons.push(`High refund rate: ${refunds.length} refunds`);
      riskScore += 10;
    }
    
    // Check account age (new accounts are riskier)
    const { data: profile } = await supabaseServer
      .from('profiles')
      .select('created_at')
      .eq('id', userId)
      .single();
    
    if (profile) {
      const accountAge = Date.now() - new Date(profile.created_at).getTime();
      const daysSinceCreation = accountAge / (1000 * 60 * 60 * 24);
      
      if (daysSinceCreation < 1) {
        reasons.push('New account (< 1 day old)');
        riskScore += 25;
      } else if (daysSinceCreation < 7) {
        reasons.push('Recent account (< 1 week old)');
        riskScore += 10;
      }
    }
    
  } catch (error) {
    console.error('Error checking user history:', error);
  }
  
  return { risk_score: riskScore, reasons };
}

/**
 * Apply fraud hold to user wallet
 */
export async function applyFraudHold(userId: string, amountCoins: number, holdUntil: string): Promise<void> {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  // Move coins from balance to hold_balance
  await supabaseServer.rpc('apply_fraud_hold', {
    p_user_id: userId,
    p_amount: amountCoins,
    p_hold_until: holdUntil,
  });
}

/**
 * Release fraud hold (manual admin action or automatic after time expires)
 */
export async function releaseFraudHold(userId: string, amountCoins: number): Promise<void> {
  if (!supabaseServer) throw new Error('Supabase server not configured');
  
  // Move coins from hold_balance back to balance
  await supabaseServer.rpc('release_fraud_hold', {
    p_user_id: userId,
    p_amount: amountCoins,
  });
}
