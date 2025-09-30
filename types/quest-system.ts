// Quest Rewards & Currency System Types

export interface CurrencyBalance {
  user_id: string;
  rubies: number;
  gold: number;
  updated_at: string;
}

export interface Quest {
  id: string;
  slug: string;
  title: string;
  description?: string;
  ruby_reward: number;
  active: boolean;
  starts_at?: string;
  ends_at?: string;
  max_claims_per_user: number;
  cooldown_seconds: number;
  verification_type: 'server' | 'manual' | 'webhook';
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface UserQuestProgress {
  id: string;
  user_id: string;
  quest_id: string;
  status: 'in_progress' | 'completed' | 'claimed' | 'rejected';
  last_action_at: string;
  claims_count: number;
  quest?: Quest;
}

export interface CurrencyTransaction {
  id: string;
  user_id: string;
  type: 'quest_reward' | 'conversion_r2g' | 'admin_adjust' | 'spend' | 'rollback';
  currency: 'rubies' | 'gold';
  amount: number;
  meta: Record<string, any>;
  created_at: string;
}

export interface ExchangeSettings {
  id: string;
  mode: 'ratio' | 'percent';
  base_rubies: number;
  gold_per_base: number;
  percent_rate: number;
  min_rubies_per_conversion: number;
  max_rubies_per_day: number;
  is_active: boolean;
  updated_by?: string;
  updated_at: string;
}

export interface ConversionQuote {
  mode: 'ratio' | 'percent';
  rubies_to_convert: number;
  gold_estimate: number;
  effective_rate_gold_per_1000: number;
  min_rubies: number;
  max_rubies_today: number;
  remaining_daily_cap: number;
  settings_snapshot: ExchangeSettings;
}

export interface ConversionResult {
  success: boolean;
  rubies_spent: number;
  gold_received: number;
  new_balances: CurrencyBalance;
  effective_rate: number;
  transaction_ids: string[];
}

export interface QuestCompletionResult {
  success: boolean;
  rubies_earned: number;
  new_balances: CurrencyBalance;
  quest: Quest;
  transaction_id: string;
  message: string;
}