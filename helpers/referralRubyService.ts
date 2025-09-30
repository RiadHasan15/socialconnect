// Import the shared supabase client to ensure session consistency
import supabaseClient from '../utils/supabase/client';

// Interfaces for the Referral & Ruby Economy System

export interface Referral {
  id: string;
  referrer_id: string;
  referred_id?: string;
  referral_code: string;
  status: 'pending' | 'completed' | 'invalid' | 'expired';
  completed_at?: string;
  profile_completed_at?: string;
  first_post_at?: string;
  signup_ip?: string;
  signup_user_agent?: string;
  device_fingerprint?: string;
  is_valid: boolean;
  invalidation_reason?: string;
  ruby_reward_amount: number;
  reward_processed: boolean;
  reward_processed_at?: string;
  campaign_id?: string;
  source_platform?: string;
  created_at: string;
  updated_at: string;
}

export interface RubyBalance {
  id: string;
  user_id: string;
  balance: number;
  total_earned: number;
  total_spent: number;
  total_converted: number;
  referral_bonus: number;
  profile_bonus: number;
  login_streak_bonus: number;
  content_bonus: number;
  created_at: string;
  updated_at: string;
}

export interface RubyTransaction {
  id: string;
  user_id: string;
  amount: number;
  transaction_type: 'earned' | 'spent' | 'refund' | 'bonus' | 'conversion' | 'admin_adjustment';
  description: string;
  reference_id?: string;
  reference_type?: string;
  campaign_id?: string;
  admin_notes?: string;
  created_at: string;
}

export interface RubyConversionRate {
  id: string;
  ruby_to_coin_rate: number;
  conversion_fee_percentage: number;
  minimum_conversion_amount: number;
  maximum_daily_conversion?: number;
  admin_set_by?: string;
  is_active: boolean;
  effective_from: string;
  effective_until?: string;
  created_at: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_type: 'referral_milestone' | 'ruby_milestone' | 'profile_completion' | 'content_creation' | 'login_streak' | 'purchase_bonus';
  achievement_name: string;
  description?: string;
  ruby_reward: number;
  badge_icon?: string;
  badge_color?: string;
  current_progress: number;
  required_progress: number;
  is_completed: boolean;
  completed_at?: string;
  tier_level?: string;
  is_milestone: boolean;
  created_at: string;
}

export interface ReferralStats {
  ruby_balance: number;
  total_earned: number;
  total_spent: number;
  total_converted: number;
  referrals: {
    total: number;
    successful: number;
    ruby_earnings: number;
  };
  achievements_completed: number;
}

export interface RubyEarningTask {
  id: string;
  name: string;
  description: string;
  ruby_reward: number;
  task_type: string;
  required_count: number;
  is_repeatable: boolean;
  cooldown_hours: number;
  is_active: boolean;
  user_tier_required?: string;
  created_at: string;
}

export interface UserTaskProgress {
  id: string;
  user_id: string;
  task_id: string;
  current_progress: number;
  is_completed: boolean;
  completed_at?: string;
  last_progress_update: string;
  ruby_reward_claimed: boolean;
  reward_claimed_at?: string;
  task?: RubyEarningTask;
}

export class ReferralRubyService {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    try {
      console.log('Getting auth session...');
      
      // Get the current session
      const { data: { session }, error } = await supabaseClient.auth.getSession();
      
      console.log('Session data:', {
        hasSession: !!session,
        hasAccessToken: !!session?.access_token,
        tokenLength: session?.access_token?.length || 0,
        error: error?.message
      });
      
      if (error) {
        console.error('Supabase session error:', error);
        throw new Error(`Session error: ${error.message}`);
      }
      
      if (!session) {
        console.error('No session found');
        throw new Error('No authentication session found. Please log in.');
      }
      
      if (!session.access_token) {
        console.error('No access token in session');
        throw new Error('No access token found. Please log in again.');
      }
      
      console.log('Auth headers created successfully');
      return {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      };
    } catch (error) {
      console.error('Error getting auth headers:', error);
      throw error; // Re-throw the original error with its message
    }
  }

  // Referral System Methods

  async createReferralLink(campaignId?: string): Promise<{ referral_code: string; referral_url: string; campaign_id?: string }> {
    const response = await fetch('/api/referrals/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({ campaign_id: campaignId }),
    });

    if (!response.ok) {
      throw new Error('Failed to create referral link');
    }

    return response.json();
  }

  async getUserReferrals(): Promise<Referral[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch('/api/referrals', {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Referrals fetch error:', response.status, errorText);
      throw new Error(`Failed to fetch referrals: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.referrals || [];
  }

  async processReferralSignup(
    referralCode: string, 
    signupData: { ip?: string; userAgent?: string; deviceFingerprint?: string }
  ): Promise<{ success: boolean; referral_id?: string; fraud_detected?: boolean; error?: string }> {
    const response = await fetch('/api/referrals/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        referral_code: referralCode,
        signup_ip: signupData.ip,
        user_agent: signupData.userAgent,
        device_fingerprint: signupData.deviceFingerprint,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to process referral signup');
    }

    return response.json();
  }

  async completeReferral(): Promise<{ success: boolean; referrer_reward?: number; referred_welcome_bonus?: number; error?: string }> {
    const response = await fetch('/api/referrals/complete', {
      method: 'POST',
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to complete referral');
    }

    return response.json();
  }

  async getReferralStats(): Promise<ReferralStats> {
    const response = await fetch('/api/referrals/stats', {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch referral stats');
    }

    return response.json();
  }

  // Ruby Economy Methods

  async getRubyBalance(): Promise<RubyBalance> {
    const headers = await this.getAuthHeaders();
    
    // Test auth first
    console.log('Testing auth with headers:', headers);
    const testResponse = await fetch('/api/test/auth', {
      method: 'GET',
      headers,
    });
    
    if (testResponse.ok) {
      const testResult = await testResponse.json();
      console.log('Auth test successful:', testResult);
    } else {
      const testError = await testResponse.text();
      console.error('Auth test failed:', testResponse.status, testError);
    }

    const response = await fetch('/api/ruby/balance', {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Ruby balance fetch error:', response.status, errorText);
      throw new Error(`Failed to fetch ruby balance: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getRubyTransactions(filters?: { 
    limit?: number; 
    page?: number; 
    type?: string 
  }): Promise<{ transactions: RubyTransaction[]; pagination: any }> {
    const params = new URLSearchParams();
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.type) params.append('type', filters.type);

    const response = await fetch(`/api/ruby/transactions?${params}`, {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch ruby transactions');
    }

    return response.json();
  }

  async getConversionRates(): Promise<RubyConversionRate> {
    const response = await fetch('/api/ruby/conversion-rates', {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch conversion rates');
    }

    return response.json();
  }

  async convertRubiesToCoins(rubyAmount: number): Promise<{
    success: boolean;
    rubies_converted?: number;
    coins_received?: number;
    fee_amount?: number;
    conversion_rate?: number;
    error?: string;
  }> {
    const response = await fetch('/api/ruby/convert', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({ ruby_amount: rubyAmount }),
    });

    if (!response.ok) {
      throw new Error('Failed to convert rubies to coins');
    }

    return response.json();
  }

  // Achievement Methods

  async getUserAchievements(): Promise<UserAchievement[]> {
    const response = await fetch('/api/ruby/achievements', {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch achievements');
    }

    const data = await response.json();
    return data.achievements || [];
  }

  async awardAchievement(
    achievementType: string,
    achievementName: string,
    rubyReward?: number,
    description?: string
  ): Promise<{ success: boolean; achievement?: string; ruby_reward?: number; error?: string }> {
    const response = await fetch('/api/ruby/achievements/award', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        achievement_type: achievementType,
        achievement_name: achievementName,
        ruby_reward: rubyReward,
        description: description,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to award achievement');
    }

    return response.json();
  }

  // Task System Methods

  async getRubyEarningTasks(): Promise<RubyEarningTask[]> {
    const response = await fetch('/api/ruby/tasks', {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch ruby earning tasks');
    }

    const data = await response.json();
    return data.tasks || [];
  }

  async getUserTaskProgress(): Promise<UserTaskProgress[]> {
    const response = await fetch('/api/ruby/tasks/progress', {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch task progress');
    }

    const data = await response.json();
    return data.progress || [];
  }

  async completeTask(taskId: string, progressIncrement: number = 1): Promise<{
    success: boolean;
    task_completed?: boolean;
    new_progress?: number;
    required_progress?: number;
    ruby_reward?: number;
    error?: string;
  }> {
    const response = await fetch('/api/ruby/tasks/complete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        task_id: taskId,
        progress_increment: progressIncrement,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to complete task');
    }

    return response.json();
  }

  // Leaderboard Methods

  async getReferralLeaderboard(limit: number = 50): Promise<any[]> {
    const response = await fetch(`/api/referrals/leaderboard?limit=${limit}`, {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch leaderboard');
    }

    const data = await response.json();
    return data.leaderboard || [];
  }

  // Social Sharing Helper
  generateShareMessage(referralCode: string, platform: 'twitter' | 'facebook' | 'instagram' | 'general' = 'general'): string {
    const baseUrl = `https://tip.social/signup?ref=${referralCode}`;
    
    const messages = {
      twitter: `🚀 Join me on Tip - the platform where creators earn real money! Use my code ${referralCode} and we both get Ruby rewards! ${baseUrl} #TipSocial #CreatorEconomy`,
      facebook: `Hey! I'm loving this new platform called Tip where creators can actually earn money from their content. Join me using my referral code ${referralCode} and we'll both get bonus Rubies! ${baseUrl}`,
      instagram: `Join me on @TipSocial! Use my code ${referralCode} for bonus rewards 💎 Link in bio!`,
      general: `Join me on Tip - the creator platform that pays! Use code ${referralCode} for bonus Rubies: ${baseUrl}`
    };

    return messages[platform];
  }

  // QR Code Generation Helper
  generateQRCodeData(referralCode: string): string {
    return `https://tip.social/signup?ref=${referralCode}`;
  }

  // Helper for device fingerprinting (basic)
  generateDeviceFingerprint(): string {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx!.textBaseline = 'top';
    ctx!.font = '14px Arial';
    ctx!.fillText('Device fingerprint', 2, 2);
    
    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      canvas.toDataURL()
    ].join('|');
    
    return btoa(fingerprint).substring(0, 32);
  }
}

export const referralRubyService = new ReferralRubyService();