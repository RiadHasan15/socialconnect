-- Referral System & Ruby Economy Database Schema
-- This schema creates a comprehensive referral and gamification system for user growth and engagement

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Referral status enum
CREATE TYPE referral_status AS ENUM ('pending', 'completed', 'invalid', 'expired');

-- Ruby transaction types enum
CREATE TYPE ruby_transaction_type AS ENUM ('earned', 'spent', 'refund', 'bonus', 'conversion', 'admin_adjustment');

-- Achievement types enum
CREATE TYPE achievement_type AS ENUM ('referral_milestone', 'ruby_milestone', 'profile_completion', 'content_creation', 'login_streak', 'purchase_bonus');

-- Main referrals table
CREATE TABLE IF NOT EXISTS referrals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    referred_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL until signup
    referral_code TEXT NOT NULL UNIQUE,
    
    -- Status and completion tracking
    status referral_status DEFAULT 'pending',
    completed_at TIMESTAMPTZ,
    profile_completed_at TIMESTAMPTZ,
    first_post_at TIMESTAMPTZ,
    
    -- Anti-fraud tracking
    signup_ip INET,
    signup_user_agent TEXT,
    device_fingerprint TEXT,
    is_valid BOOLEAN DEFAULT true,
    invalidation_reason TEXT,
    
    -- Reward tracking
    ruby_reward_amount INTEGER DEFAULT 0,
    reward_processed BOOLEAN DEFAULT false,
    reward_processed_at TIMESTAMPTZ,
    
    -- Metadata
    campaign_id TEXT, -- For tracking referral campaigns
    source_platform TEXT, -- Where the referral was shared (twitter, instagram, etc.)
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent self-referrals
    CHECK (referrer_id != referred_id)
);

-- Referral reward status enum
CREATE TYPE referral_reward_status AS ENUM ('pending', 'processed', 'cancelled');

-- Referral rewards configuration table
CREATE TABLE IF NOT EXISTS referral_rewards (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    referral_id UUID NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
    ruby_amount INTEGER NOT NULL,
    milestone_type TEXT, -- 'signup', 'profile_completion', 'first_post', etc.
    status referral_reward_status DEFAULT 'pending',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    
    UNIQUE(referral_id, milestone_type) -- One reward per milestone per referral
);

-- Ruby balances table (enhanced from existing if needed)
CREATE TABLE IF NOT EXISTS ruby_balances (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    balance INTEGER DEFAULT 0,
    total_earned INTEGER DEFAULT 0,
    total_spent INTEGER DEFAULT 0,
    total_converted INTEGER DEFAULT 0, -- Rubies converted to coins
    
    -- Bonus tracking
    referral_bonus INTEGER DEFAULT 0,
    profile_bonus INTEGER DEFAULT 0,
    login_streak_bonus INTEGER DEFAULT 0,
    content_bonus INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ruby transactions table (enhanced from existing if needed)
CREATE TABLE IF NOT EXISTS ruby_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL, -- Positive for earned, negative for spent
    transaction_type ruby_transaction_type NOT NULL,
    description TEXT,
    
    -- Reference tracking
    reference_id UUID, -- Link to referrals, achievements, purchases, etc.
    reference_type TEXT, -- 'referral', 'achievement', 'conversion', etc.
    
    -- Metadata
    campaign_id TEXT,
    admin_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ruby conversion rates table
CREATE TABLE IF NOT EXISTS ruby_conversion_rates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    ruby_to_coin_rate DECIMAL(10,4) NOT NULL, -- How many rubies = 1 coin
    conversion_fee_percentage DECIMAL(5,2) DEFAULT 0, -- Fee percentage (0-100)
    minimum_conversion_amount INTEGER DEFAULT 100, -- Minimum rubies to convert
    maximum_daily_conversion INTEGER, -- Daily conversion limit per user
    
    -- Admin management
    admin_set_by UUID REFERENCES auth.users(id),
    is_active BOOLEAN DEFAULT true,
    effective_from TIMESTAMPTZ DEFAULT NOW(),
    effective_until TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ruby conversion history table
CREATE TABLE IF NOT EXISTS ruby_conversions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rubies_amount INTEGER NOT NULL,
    coins_received INTEGER NOT NULL,
    conversion_rate DECIMAL(10,4) NOT NULL,
    fee_amount INTEGER DEFAULT 0,
    
    -- Transaction references
    ruby_transaction_id UUID REFERENCES ruby_transactions(id),
    coin_transaction_id UUID, -- Reference to ledger_entries or transactions
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Achievements system table
CREATE TABLE IF NOT EXISTS user_achievements (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    achievement_type achievement_type NOT NULL,
    achievement_name TEXT NOT NULL,
    description TEXT,
    
    -- Reward details
    ruby_reward INTEGER DEFAULT 0,
    badge_icon TEXT,
    badge_color TEXT,
    
    -- Progress tracking
    current_progress INTEGER DEFAULT 0,
    required_progress INTEGER DEFAULT 1,
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    
    -- Metadata
    tier_level TEXT, -- 'bronze', 'silver', 'gold', 'platinum'
    is_milestone BOOLEAN DEFAULT false,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, achievement_type, achievement_name)
);

-- Referral campaigns table (for tracking different referral initiatives)
CREATE TABLE IF NOT EXISTS referral_campaigns (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    
    -- Campaign settings
    ruby_reward_per_referral INTEGER DEFAULT 50,
    bonus_multiplier DECIMAL(3,2) DEFAULT 1.0,
    max_referrals_per_user INTEGER,
    
    -- Timing
    start_date TIMESTAMPTZ DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    
    -- Admin
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily login streak tracking
CREATE TABLE IF NOT EXISTS user_login_streaks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_login_date DATE,
    
    -- Ruby rewards for streaks
    total_streak_rubies INTEGER DEFAULT 0,
    last_streak_reward_date DATE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ruby earning tasks and milestones
CREATE TABLE IF NOT EXISTS ruby_earning_tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    ruby_reward INTEGER NOT NULL,
    
    -- Task configuration
    task_type TEXT NOT NULL, -- 'profile_completion', 'first_post', 'follow_users', etc.
    required_count INTEGER DEFAULT 1,
    is_repeatable BOOLEAN DEFAULT false,
    cooldown_hours INTEGER DEFAULT 0,
    
    -- Availability
    is_active BOOLEAN DEFAULT true,
    user_tier_required TEXT, -- 'free', 'pro', 'elite', null for all
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User task progress tracking
CREATE TABLE IF NOT EXISTS user_task_progress (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES ruby_earning_tasks(id) ON DELETE CASCADE,
    
    -- Progress tracking
    current_progress INTEGER DEFAULT 0,
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    last_progress_update TIMESTAMPTZ DEFAULT NOW(),
    
    -- Reward tracking
    ruby_reward_claimed BOOLEAN DEFAULT false,
    reward_claimed_at TIMESTAMPTZ,
    
    UNIQUE(user_id, task_id, completed_at) -- Allow repeatable tasks
);

-- Referral leaderboard (materialized view for performance)
CREATE TABLE IF NOT EXISTS referral_leaderboard_cache (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    total_referrals INTEGER DEFAULT 0,
    successful_referrals INTEGER DEFAULT 0,
    total_ruby_rewards INTEGER DEFAULT 0,
    leaderboard_rank INTEGER,
    
    -- Time period stats
    monthly_referrals INTEGER DEFAULT 0,
    weekly_referrals INTEGER DEFAULT 0,
    
    last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- Fraud detection and prevention
CREATE TABLE IF NOT EXISTS referral_fraud_detection (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    referral_id UUID REFERENCES referrals(id) ON DELETE CASCADE,
    
    -- Fraud signals
    fraud_type TEXT NOT NULL, -- 'duplicate_ip', 'device_similarity', 'velocity', etc.
    risk_score INTEGER DEFAULT 0, -- 0-100
    details JSONB,
    
    -- Actions taken
    action_taken TEXT, -- 'flagged', 'blocked', 'manual_review', 'cleared'
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);
CREATE INDEX IF NOT EXISTS idx_ruby_transactions_user ON ruby_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_ruby_transactions_type ON ruby_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_type ON user_achievements(achievement_type);
CREATE INDEX IF NOT EXISTS idx_ruby_conversions_user ON ruby_conversions(user_id);
CREATE INDEX IF NOT EXISTS idx_referral_rewards_user ON referral_rewards(user_id);
CREATE INDEX IF NOT EXISTS idx_user_task_progress_user ON user_task_progress(user_id);

-- RLS Policies

-- Referrals: Users can see own referrals, admins can see all
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own referrals" ON referrals
    FOR SELECT USING (referrer_id = auth.uid() OR referred_id = auth.uid());

CREATE POLICY "Users can create referrals" ON referrals
    FOR INSERT WITH CHECK (referrer_id = auth.uid());

CREATE POLICY "Users can update own referrals" ON referrals
    FOR UPDATE USING (referrer_id = auth.uid() OR referred_id = auth.uid());

CREATE POLICY "Admins can manage all referrals" ON referrals
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Ruby balances: Users see own, admins see all
ALTER TABLE ruby_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ruby balance" ON ruby_balances
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own ruby balance" ON ruby_balances
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Admins can view all ruby balances" ON ruby_balances
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Ruby transactions: Users see own, admins see all
ALTER TABLE ruby_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ruby transactions" ON ruby_transactions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can insert ruby transactions" ON ruby_transactions
    FOR INSERT WITH CHECK (true); -- System operations

CREATE POLICY "Admins can manage all ruby transactions" ON ruby_transactions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Similar policies for other tables...
ALTER TABLE referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_conversion_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_login_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_earning_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_task_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_leaderboard_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_fraud_detection ENABLE ROW LEVEL SECURITY;

-- Add policies for user achievements
CREATE POLICY "Users can view own achievements" ON user_achievements
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can manage achievements" ON user_achievements
    FOR ALL WITH CHECK (true);

-- Add policies for ruby conversions
CREATE POLICY "Users can view own conversions" ON ruby_conversions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create conversions" ON ruby_conversions
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- Add policies for task progress
CREATE POLICY "Users can view own task progress" ON user_task_progress
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own task progress" ON user_task_progress
    FOR ALL USING (user_id = auth.uid());

-- Triggers for automatic updates
CREATE OR REPLACE FUNCTION update_ruby_balance_on_transaction()
RETURNS TRIGGER AS $$
BEGIN
    -- Update ruby balance when transaction created
    INSERT INTO ruby_balances (user_id, balance, total_earned, total_spent, total_converted)
    VALUES (
        NEW.user_id, 
        NEW.amount, 
        CASE WHEN NEW.amount > 0 THEN NEW.amount ELSE 0 END,
        CASE WHEN NEW.amount < 0 THEN ABS(NEW.amount) ELSE 0 END,
        CASE WHEN NEW.transaction_type = 'conversion' THEN ABS(NEW.amount) ELSE 0 END
    )
    ON CONFLICT (user_id) DO UPDATE SET
        balance = ruby_balances.balance + NEW.amount,
        total_earned = ruby_balances.total_earned + CASE WHEN NEW.amount > 0 THEN NEW.amount ELSE 0 END,
        total_spent = ruby_balances.total_spent + CASE WHEN NEW.amount < 0 THEN ABS(NEW.amount) ELSE 0 END,
        total_converted = ruby_balances.total_converted + CASE WHEN NEW.transaction_type = 'conversion' THEN ABS(NEW.amount) ELSE 0 END,
        updated_at = NOW();
        
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ruby_balance_trigger
    AFTER INSERT ON ruby_transactions
    FOR EACH ROW EXECUTE FUNCTION update_ruby_balance_on_transaction();

-- Function to update referral status and award rubies
CREATE OR REPLACE FUNCTION process_referral_completion()
RETURNS TRIGGER AS $$
BEGIN
    -- When a user completes their profile, mark referrals as completed
    IF (TG_TABLE_NAME = 'profiles' AND NEW.bio IS NOT NULL AND OLD.bio IS NULL) THEN
        UPDATE referrals 
        SET 
            status = 'completed',
            completed_at = NOW(),
            profile_completed_at = NOW()
        WHERE referred_id = NEW.id AND status = 'pending';
        
        -- Award ruby reward to referrer
        INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type, reference_id)
        SELECT 
            r.referrer_id,
            50, -- Default ruby reward
            'earned',
            'Referral bonus - friend completed profile',
            'referral',
            r.id
        FROM referrals r 
        WHERE r.referred_id = NEW.id AND r.status = 'completed' AND NOT r.reward_processed;
        
        -- Mark reward as processed
        UPDATE referrals 
        SET reward_processed = true, reward_processed_at = NOW()
        WHERE referred_id = NEW.id AND status = 'completed';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Note: Create trigger on profiles table manually after confirming table structure:
-- CREATE TRIGGER process_referral_completion_trigger
--     AFTER UPDATE ON profiles
--     FOR EACH ROW EXECUTE FUNCTION process_referral_completion();

-- Function to update login streaks and award rubies
CREATE OR REPLACE FUNCTION update_login_streak()
RETURNS TRIGGER AS $$
DECLARE
    today DATE := CURRENT_DATE;
    streak_record RECORD;
    ruby_reward INTEGER := 0;
BEGIN
    -- Get or create streak record
    SELECT * INTO streak_record FROM user_login_streaks WHERE user_id = NEW.id;
    
    IF NOT FOUND THEN
        INSERT INTO user_login_streaks (user_id, current_streak, longest_streak, last_login_date)
        VALUES (NEW.id, 1, 1, today)
        RETURNING * INTO streak_record;
    ELSE
        -- Check if login is consecutive
        IF streak_record.last_login_date = today - INTERVAL '1 day' THEN
            -- Consecutive login - increment streak
            UPDATE user_login_streaks 
            SET 
                current_streak = current_streak + 1,
                longest_streak = GREATEST(longest_streak, current_streak + 1),
                last_login_date = today,
                updated_at = NOW()
            WHERE user_id = NEW.id;
            
            -- Award rubies for streak milestones
            CASE 
                WHEN (streak_record.current_streak + 1) % 7 = 0 THEN ruby_reward := 20; -- Weekly streak
                WHEN (streak_record.current_streak + 1) % 30 = 0 THEN ruby_reward := 100; -- Monthly streak
                WHEN (streak_record.current_streak + 1) >= 3 THEN ruby_reward := 5; -- Daily bonus after 3 days
            END CASE;
            
        ELSIF streak_record.last_login_date < today THEN
            -- Login after gap - reset streak
            UPDATE user_login_streaks 
            SET 
                current_streak = 1,
                last_login_date = today,
                updated_at = NOW()
            WHERE user_id = NEW.id;
        END IF;
    END IF;
    
    -- Award ruby reward if applicable
    IF ruby_reward > 0 THEN
        INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type)
        VALUES (NEW.id, ruby_reward, 'earned', 'Login streak bonus', 'login_streak');
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Insert default ruby earning tasks
INSERT INTO ruby_earning_tasks (name, description, ruby_reward, task_type, required_count, is_repeatable) VALUES
('Complete Profile', 'Fill out your bio, add profile picture', 25, 'profile_completion', 1, false),
('First Post', 'Create your first post on the platform', 15, 'first_post', 1, false),
('Follow 5 Users', 'Follow 5 creators to discover content', 10, 'follow_users', 5, false),
('Upload Profile Picture', 'Add a profile picture to your account', 5, 'profile_picture', 1, false),
('Daily Login', 'Login to your account daily', 2, 'daily_login', 1, true),
('Invite Friend', 'Invite a friend who completes their profile', 50, 'referral', 1, true);

-- Insert default conversion rate
INSERT INTO ruby_conversion_rates (ruby_to_coin_rate, conversion_fee_percentage, minimum_conversion_amount, is_active) 
VALUES (100.0, 5.0, 100, true);