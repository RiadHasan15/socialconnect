import supabase from '../utils/supabase/client';
import type { 
  CurrencyBalance, 
  Quest, 
  UserQuestProgress, 
  CurrencyTransaction, 
  ExchangeSettings,
  ConversionQuote,
  ConversionResult,
  QuestCompletionResult
} from '../types/quest-system';

// Use dynamic typing for new tables
const dynamicSupabase = supabase as any;

export class QuestCurrencyService {
  /**
   * Get user's currency balances (Rubies & Gold) from profiles table
   */
  static async getUserBalance(userId: string): Promise<CurrencyBalance | null> {
    try {
      const { data, error } = await dynamicSupabase
        .from('profiles')
        .select('id, ruby_balance, coin_balance')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching user balance:', error);
        return null;
      }

      // Return balance in expected format (using coin_balance as gold equivalent)
      return data ? {
        user_id: userId,
        rubies: data.ruby_balance || 0,
        gold: data.coin_balance || 0,
        updated_at: new Date().toISOString()
      } : {
        user_id: userId,
        rubies: 0,
        gold: 0,
        updated_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error in getUserBalance:', error);
      return null;
    }
  }

  /**
   * Get active quests
   */
  static async getActiveQuests(): Promise<Quest[]> {
    try {
      const { data, error } = await dynamicSupabase
        .from('quests')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching quests:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getActiveQuests:', error);
      return [];
    }
  }

  /**
   * Get user's quest progress
   */
  static async getUserQuestProgress(userId: string): Promise<UserQuestProgress[]> {
    try {
      const { data, error } = await dynamicSupabase
        .from('user_quest_progress')
        .select(`
          *,
          quest:quests(*)
        `)
        .eq('user_id', userId);

      if (error) {
        console.error('Error fetching user quest progress:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getUserQuestProgress:', error);
      return [];
    }
  }

  /**
   * Get user's recent currency transactions
   */
  static async getUserTransactions(userId: string, limit: number = 20): Promise<CurrencyTransaction[]> {
    try {
      const { data, error } = await dynamicSupabase
        .from('currency_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching user transactions:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getUserTransactions:', error);
      return [];
    }
  }

  /**
   * Get active exchange settings
   */
  static async getExchangeSettings(): Promise<ExchangeSettings | null> {
    try {
      const { data, error } = await dynamicSupabase
        .from('exchange_settings')
        .select('*')
        .eq('is_active', true)
        .single();

      if (error) {
        console.error('Error fetching exchange settings:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getExchangeSettings:', error);
      return null;
    }
  }

  /**
   * Calculate conversion quote
   */
  static calculateConversion(
    rubiesToConvert: number, 
    settings: ExchangeSettings,
    remainingDailyCap: number
  ): ConversionQuote {
    let goldEstimate = 0;

    if (settings.mode === 'percent') {
      goldEstimate = Math.floor(rubiesToConvert * settings.percent_rate);
    } else {
      goldEstimate = Math.floor((rubiesToConvert / settings.base_rubies) * settings.gold_per_base);
    }

    const effectiveRateGoldPer1000 = settings.mode === 'percent' 
      ? Math.floor(1000 * settings.percent_rate)
      : Math.floor((1000 / settings.base_rubies) * settings.gold_per_base);

    return {
      mode: settings.mode,
      rubies_to_convert: rubiesToConvert,
      gold_estimate: goldEstimate,
      effective_rate_gold_per_1000: effectiveRateGoldPer1000,
      min_rubies: settings.min_rubies_per_conversion,
      max_rubies_today: settings.max_rubies_per_day,
      remaining_daily_cap: remainingDailyCap,
      settings_snapshot: settings
    };
  }

  /**
   * Format currency amount with proper display
   */
  static formatCurrency(amount: number, currency: 'rubies' | 'gold'): string {
    const formatter = new Intl.NumberFormat('en-US');
    const symbol = currency === 'rubies' ? '💎' : '🪙'; // Diamond emoji for rubies
    return `${symbol} ${formatter.format(amount)}`;
  }

  /**
   * Get quest cooldown info
   */
  static getQuestCooldownInfo(quest: Quest, progress?: UserQuestProgress): {
    canClaim: boolean;
    cooldownEndTime?: Date;
    timeRemaining?: number;
    reason?: string;
  } {
    const now = new Date();
    
    // Check if quest is active
    if (!quest.active) {
      return { canClaim: false, reason: 'Quest is not active' };
    }

    // Check time window
    if (quest.starts_at && new Date(quest.starts_at) > now) {
      return { canClaim: false, reason: 'Quest has not started yet' };
    }

    if (quest.ends_at && new Date(quest.ends_at) < now) {
      return { canClaim: false, reason: 'Quest has ended' };
    }

    if (!progress) {
      return { canClaim: true };
    }

    // Check max claims
    if (progress.claims_count >= quest.max_claims_per_user) {
      return { canClaim: false, reason: 'Maximum claims reached' };
    }

    // Check cooldown
    if (quest.cooldown_seconds > 0 && progress.last_action_at) {
      const lastAction = new Date(progress.last_action_at);
      const cooldownEndTime = new Date(lastAction.getTime() + quest.cooldown_seconds * 1000);
      
      if (cooldownEndTime > now) {
        const timeRemaining = cooldownEndTime.getTime() - now.getTime();
        return { 
          canClaim: false, 
          cooldownEndTime,
          timeRemaining,
          reason: 'Quest is on cooldown' 
        };
      }
    }

    return { canClaim: true };
  }

  /**
   * Format time remaining for display
   */
  static formatTimeRemaining(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }
}

export default QuestCurrencyService;