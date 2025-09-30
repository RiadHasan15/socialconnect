import { createClient } from '@supabase/supabase-js';

const supabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export interface Raffle {
  id: string;
  title: string;
  description?: string;
  rich_description?: any;
  image_url?: string;
  status: 'coming_soon' | 'live' | 'closed' | 'cancelled';
  start_time: string;
  end_time: string;
  max_entries_per_user: number;
  max_total_entries?: number;
  min_entries_required: number;
  coin_entry_cost: number;
  ruby_entry_cost: number;
  winner_count: number;
  winners_drawn_at?: string;
  total_entries: number;
  total_participants: number;
  show_on_feed: boolean;
  created_at: string;
  updated_at: string;
  raffle_prizes?: RafflePrize[];
  raffle_tasks?: RaffleTask[];
  user_entries?: RaffleEntry[];
  user_entry_count?: number;
}

export interface RafflePrize {
  id: string;
  raffle_id: string;
  name: string;
  description?: string;
  image_url?: string;
  quantity: number;
  position: number;
}

export interface RaffleTask {
  id: string;
  raffle_id: string;
  task_type: 'invite_friends' | 'complete_profile' | 'create_post' | 'follow_users';
  title: string;
  description?: string;
  target_count: number;
  entries_awarded: number;
  max_completions: number;
  is_active: boolean;
}

export interface RaffleEntry {
  id: string;
  raffle_id: string;
  user_id: string;
  entry_method: 'coins' | 'rubies' | 'task';
  coins_paid: number;
  rubies_paid: number;
  created_at: string;
}

export interface ReferralLink {
  id: string;
  user_id: string;
  raffle_id?: string;
  referral_code: string;
  referral_url?: string;
  expires_at?: string;
  max_uses: number;
  current_uses: number;
  is_active: boolean;
  created_at: string;
}

export interface ReferralStats {
  total_referrals: number;
  completed_referrals: number;
  pending_referrals: number;
  success_rate: string;
}

export interface UserRaffleStats {
  total_entries: number;
  total_raffles: number;
  total_wins: number;
  coins_spent: number;
  rubies_spent: number;
}

class RaffleService {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    const { data: { session } } = await supabaseClient.auth.getSession();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
    
    return headers;
  }

  // Public methods - Raffle Management

  async getRaffles(filters?: {
    status?: string;
    show_on_feed?: boolean;
    page?: number;
    limit?: number;
  }) {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.show_on_feed !== undefined) params.append('show_on_feed', filters.show_on_feed.toString());
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await fetch(`/api/raffles?${params}`, {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch raffles');
    }

    return response.json();
  }

  async getRaffle(raffleId: string): Promise<Raffle> {
    const response = await fetch(`/api/raffles/${raffleId}`, {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch raffle');
    }

    return response.json();
  }

  async enterRaffle(raffleId: string, entryCount: number = 1, currency: 'coins' | 'rubies' = 'coins') {
    const response = await fetch(`/api/raffles/entry/${raffleId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        entry_count: entryCount,
        currency: currency,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to enter raffle');
    }

    return response.json();
  }

  // Referral System

  async generateReferralLink(raffleId?: string): Promise<ReferralLink> {
    const response = await fetch('/api/raffles/referrals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        raffle_id: raffleId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate referral link');
    }

    return response.json();
  }

  async getReferralStats(): Promise<{
    referral_links: ReferralLink[];
    summary: ReferralStats;
  }> {
    const response = await fetch('/api/raffles/referrals', {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch referral stats');
    }

    return response.json();
  }

  async trackReferralSignup(referralCode: string, signupIp?: string, userAgent?: string) {
    const response = await fetch('/api/raffles/track-signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        referral_code: referralCode,
        signup_ip: signupIp,
        user_agent: userAgent,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to track referral signup');
    }

    return response.json();
  }

  // User Stats

  async getUserRaffleStats(): Promise<UserRaffleStats> {
    const { data, error } = await supabaseClient.rpc('get_user_raffle_stats');

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  // Ruby Balance Management

  async getRubyBalance() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabaseClient
      .from('ruby_balances')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') { // Not found error
      throw error;
    }

    return data || { 
      balance: 0, 
      total_earned: 0, 
      total_spent: 0 
    };
  }

  async getRubyTransactions(limit: number = 20, offset: number = 0) {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabaseClient
      .from('ruby_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data;
  }

  // Profile completion check

  async isProfileComplete(): Promise<boolean> {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabaseClient.rpc('is_profile_complete', {
      user_uuid: user.id
    });

    if (error) {
      console.error('Error checking profile completion:', error);
      return false;
    }

    return data || false;
  }

  // Admin methods

  async createRaffle(raffleData: Partial<Raffle>) {
    const response = await fetch('/api/raffles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify(raffleData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create raffle');
    }

    return response.json();
  }

  async updateRaffle(raffleId: string, updates: Partial<Raffle>) {
    const response = await fetch(`/api/raffles/${raffleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update raffle');
    }

    return response.json();
  }

  async deleteRaffle(raffleId: string) {
    const response = await fetch(`/api/raffles/${raffleId}`, {
      method: 'DELETE',
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete raffle');
    }
  }

  async drawWinners(raffleId: string, confirm: boolean = true) {
    const response = await fetch('/api/admin/raffles/draw-winners', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({
        raffle_id: raffleId,
        confirm: confirm,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to draw winners');
    }

    return response.json();
  }

  async getRaffleWinners(raffleId: string) {
    const response = await fetch(`/api/admin/raffles/draw-winners?raffle_id=${raffleId}`, {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch raffle winners');
    }

    return response.json();
  }

  async checkRaffleEligibility(raffleId: string) {
    const response = await fetch(`/api/raffles/eligibility/${raffleId}`, {
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to check raffle eligibility');
    }

    return response.json();
  }

  async handleFailedRaffle(raffleId: string) {
    const response = await fetch('/api/admin/raffles/handle-failed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...await this.getAuthHeaders(),
      },
      body: JSON.stringify({ raffle_id: raffleId }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to handle failed raffle');
    }

    return response.json();
  }
}

export const raffleService = new RaffleService();