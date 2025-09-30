-- Raffle System Database Schema
-- This schema creates a comprehensive raffle system with coins/rubies integration, referral tracking, and anti-cheat measures

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Raffle statuses enum
CREATE TYPE raffle_status AS ENUM ('coming_soon', 'live', 'closed', 'cancelled');

-- Entry methods enum  
CREATE TYPE entry_method AS ENUM ('coins', 'rubies', 'task');

-- Task types enum
CREATE TYPE task_type AS ENUM ('invite_friends', 'complete_profile', 'create_post', 'follow_users');

-- Main raffles table
CREATE TABLE IF NOT EXISTS raffles (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    rich_description JSONB, -- Rich text editor content
    image_url TEXT,
    status raffle_status DEFAULT 'coming_soon',
    
    -- Timing
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Entry configuration
    max_entries_per_user INTEGER DEFAULT 10,
    max_total_entries INTEGER,
    min_entries_required INTEGER DEFAULT 0, -- Minimum entries before raffle can complete
    coin_entry_cost INTEGER DEFAULT 0, -- Cost in coins per entry
    ruby_entry_cost INTEGER DEFAULT 0, -- Cost in rubies per entry
    
    -- Winners
    winner_count INTEGER DEFAULT 1,
    winners_drawn_at TIMESTAMPTZ,
    
    -- Admin
    created_by UUID REFERENCES auth.users(id),
    
    -- Metrics
    total_entries INTEGER DEFAULT 0,
    total_participants INTEGER DEFAULT 0,
    
    -- Feed display
    show_on_feed BOOLEAN DEFAULT false
);

-- Raffle prizes table
CREATE TABLE IF NOT EXISTS raffle_prizes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    quantity INTEGER DEFAULT 1,
    position INTEGER DEFAULT 1, -- For ordering in UI
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Raffle entries table (tracks all user entries)
CREATE TABLE IF NOT EXISTS raffle_entries (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    entry_method entry_method NOT NULL,
    
    -- Payment tracking
    coins_paid INTEGER DEFAULT 0,
    rubies_paid INTEGER DEFAULT 0,
    transaction_id UUID, -- Link to ledger entry
    
    -- Task tracking
    task_id UUID, -- References raffle_tasks if task-based entry
    referral_id UUID, -- References referrals if referral-based entry
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(raffle_id, user_id, id) -- Allow multiple entries per user per raffle
);

-- Raffle tasks table (optional tasks for earning entries)
CREATE TABLE IF NOT EXISTS raffle_tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
    task_type task_type NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    
    -- Task configuration
    target_count INTEGER DEFAULT 1, -- e.g., "invite 5 friends"
    entries_awarded INTEGER DEFAULT 1, -- entries given when task completed
    max_completions INTEGER DEFAULT 1, -- how many times user can complete this task
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Track user progress on raffle tasks
CREATE TABLE IF NOT EXISTS raffle_task_progress (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES raffle_tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    
    -- Progress tracking
    current_count INTEGER DEFAULT 0,
    target_count INTEGER NOT NULL,
    completed_count INTEGER DEFAULT 0, -- How many times completed
    
    -- Status
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    entries_awarded INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(raffle_id, task_id, user_id)
);

-- Referrals table for invite tracking
CREATE TABLE IF NOT EXISTS referrals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    referrer_id UUID NOT NULL REFERENCES auth.users(id),
    referred_id UUID REFERENCES auth.users(id), -- NULL until signup
    referral_code TEXT NOT NULL UNIQUE,
    
    -- Tracking
    signup_ip INET,
    signup_user_agent TEXT,
    signup_at TIMESTAMPTZ,
    profile_completed_at TIMESTAMPTZ,
    
    -- Anti-cheat
    is_valid BOOLEAN DEFAULT true,
    invalidation_reason TEXT,
    
    -- Raffle context (if referral for specific raffle)
    raffle_id UUID REFERENCES raffles(id),
    task_id UUID REFERENCES raffle_tasks(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent self-referrals
    CHECK (referrer_id != referred_id)
);

-- Referral links table for generating unique links
CREATE TABLE IF NOT EXISTS referral_links (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    raffle_id UUID REFERENCES raffles(id), -- NULL for general referrals
    referral_code TEXT NOT NULL,
    
    -- Link configuration
    expires_at TIMESTAMPTZ,
    max_uses INTEGER,
    current_uses INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, raffle_id) -- One active link per user per raffle
);

-- Raffle winners table
CREATE TABLE IF NOT EXISTS raffle_winners (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    prize_id UUID REFERENCES raffle_prizes(id),
    
    -- Winner details
    winning_entry_id UUID REFERENCES raffle_entries(id),
    position INTEGER, -- 1st place, 2nd place, etc.
    
    -- Prize fulfillment
    prize_claimed BOOLEAN DEFAULT false,
    prize_claimed_at TIMESTAMPTZ,
    fulfillment_notes TEXT,
    
    -- Drawing details
    drawn_at TIMESTAMPTZ DEFAULT NOW(),
    drawn_by UUID REFERENCES auth.users(id), -- Admin who drew
    random_seed TEXT, -- For transparency
    
    UNIQUE(raffle_id, user_id) -- One win per user per raffle
);

-- Ruby balances table (if not exists)
CREATE TABLE IF NOT EXISTS ruby_balances (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) UNIQUE,
    balance INTEGER DEFAULT 0,
    total_earned INTEGER DEFAULT 0,
    total_spent INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ruby transactions table (if not exists)
CREATE TABLE IF NOT EXISTS ruby_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    amount INTEGER NOT NULL, -- Positive for earned, negative for spent
    transaction_type TEXT NOT NULL, -- 'earned', 'spent', 'refund'
    description TEXT,
    reference_id UUID, -- Link to raffle_entries, etc.
    reference_type TEXT, -- 'raffle_entry', 'task_completion', etc.
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_raffles_status ON raffles(status);
CREATE INDEX IF NOT EXISTS idx_raffles_timing ON raffles(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_raffle_entries_user ON raffle_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_raffle_entries_raffle ON raffle_entries(raffle_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_ruby_transactions_user ON ruby_transactions(user_id);

-- RLS Policies

-- Raffles: Public read for live/coming_soon, admin full access
ALTER TABLE raffles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active raffles" ON raffles
    FOR SELECT USING (status IN ('live', 'coming_soon'));

CREATE POLICY "Admins can manage raffles" ON raffles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Raffle prizes: Public read, admin manage
ALTER TABLE raffle_prizes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view prizes" ON raffle_prizes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM raffles 
            WHERE raffles.id = raffle_id 
            AND raffles.status IN ('live', 'coming_soon', 'closed')
        )
    );

CREATE POLICY "Admins can manage prizes" ON raffle_prizes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Raffle entries: Users see own, admins see all
ALTER TABLE raffle_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own entries" ON raffle_entries
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create entries" ON raffle_entries
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all entries" ON raffle_entries
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Similar policies for other tables...
ALTER TABLE raffle_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE raffle_task_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE raffle_winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_transactions ENABLE ROW LEVEL SECURITY;

-- Add RLS policies for task progress
CREATE POLICY "Users can view own task progress" ON raffle_task_progress
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own task progress" ON raffle_task_progress
    FOR ALL USING (user_id = auth.uid());

-- Add RLS policies for referrals
CREATE POLICY "Users can view own referrals" ON referrals
    FOR SELECT USING (referrer_id = auth.uid() OR referred_id = auth.uid());

CREATE POLICY "Users can create referrals" ON referrals
    FOR INSERT WITH CHECK (referrer_id = auth.uid());

-- Add RLS policies for ruby balances
CREATE POLICY "Users can view own ruby balance" ON ruby_balances
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own ruby balance" ON ruby_balances
    FOR ALL USING (user_id = auth.uid());

-- Add RLS policies for ruby transactions
CREATE POLICY "Users can view own ruby transactions" ON ruby_transactions
    FOR SELECT USING (user_id = auth.uid());

-- Triggers for automatic updates
CREATE OR REPLACE FUNCTION update_raffle_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update total entries and participants count
    UPDATE raffles SET 
        total_entries = (
            SELECT COUNT(*) FROM raffle_entries 
            WHERE raffle_id = COALESCE(NEW.raffle_id, OLD.raffle_id)
        ),
        total_participants = (
            SELECT COUNT(DISTINCT user_id) FROM raffle_entries 
            WHERE raffle_id = COALESCE(NEW.raffle_id, OLD.raffle_id)
        ),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.raffle_id, OLD.raffle_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_raffle_stats_trigger
    AFTER INSERT OR DELETE ON raffle_entries
    FOR EACH ROW EXECUTE FUNCTION update_raffle_stats();

-- Function to update ruby balance
CREATE OR REPLACE FUNCTION update_ruby_balance()
RETURNS TRIGGER AS $$
BEGIN
    -- Update ruby balance when transaction created
    INSERT INTO ruby_balances (user_id, balance, total_earned, total_spent)
    VALUES (NEW.user_id, NEW.amount, 
            CASE WHEN NEW.amount > 0 THEN NEW.amount ELSE 0 END,
            CASE WHEN NEW.amount < 0 THEN ABS(NEW.amount) ELSE 0 END)
    ON CONFLICT (user_id) DO UPDATE SET
        balance = ruby_balances.balance + NEW.amount,
        total_earned = ruby_balances.total_earned + CASE WHEN NEW.amount > 0 THEN NEW.amount ELSE 0 END,
        total_spent = ruby_balances.total_spent + CASE WHEN NEW.amount < 0 THEN ABS(NEW.amount) ELSE 0 END,
        updated_at = NOW();
        
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ruby_balance_trigger
    AFTER INSERT ON ruby_transactions
    FOR EACH ROW EXECUTE FUNCTION update_ruby_balance();