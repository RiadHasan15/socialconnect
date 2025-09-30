-- CLEAN Ruby Economy Schema Installation
-- Run this instead of the main schema file to avoid conflicts

-- Step 1: Clean up any existing conflicting objects
DROP TABLE IF EXISTS referrals CASCADE;
DROP TABLE IF EXISTS referral_rewards CASCADE;
DROP TABLE IF EXISTS ruby_balances CASCADE;
DROP TABLE IF EXISTS ruby_transactions CASCADE;
DROP TABLE IF EXISTS ruby_conversion_rates CASCADE;
DROP TABLE IF EXISTS ruby_conversions CASCADE;
DROP TABLE IF EXISTS user_achievements CASCADE;
DROP TABLE IF EXISTS referral_campaigns CASCADE;
DROP TABLE IF EXISTS user_login_streaks CASCADE;
DROP TABLE IF EXISTS ruby_earning_tasks CASCADE;
DROP TABLE IF EXISTS user_task_progress CASCADE;
DROP TABLE IF EXISTS referral_leaderboard_cache CASCADE;
DROP TABLE IF EXISTS referral_fraud_detection CASCADE;

-- Drop existing enums
DROP TYPE IF EXISTS referral_status CASCADE;
DROP TYPE IF EXISTS ruby_transaction_type CASCADE;
DROP TYPE IF EXISTS achievement_type CASCADE;
DROP TYPE IF EXISTS referral_reward_status CASCADE;

-- Step 2: Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Step 3: Create enums
CREATE TYPE referral_status AS ENUM ('pending', 'completed', 'invalid', 'expired');
CREATE TYPE ruby_transaction_type AS ENUM ('earned', 'spent', 'refund', 'bonus', 'conversion', 'admin_adjustment');
CREATE TYPE achievement_type AS ENUM ('referral_milestone', 'ruby_milestone', 'profile_completion', 'content_creation', 'login_streak', 'purchase_bonus');
CREATE TYPE referral_reward_status AS ENUM ('pending', 'processed', 'cancelled');

-- Step 4: Create core tables one by one

-- Referrals table
CREATE TABLE referrals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    referred_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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
    campaign_id TEXT,
    source_platform TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent self-referrals
    CHECK (referrer_id != referred_id)
);

-- Ruby balances table
CREATE TABLE ruby_balances (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    balance INTEGER DEFAULT 0,
    total_earned INTEGER DEFAULT 0,
    total_spent INTEGER DEFAULT 0,
    total_converted INTEGER DEFAULT 0,
    
    -- Bonus tracking
    referral_bonus INTEGER DEFAULT 0,
    profile_bonus INTEGER DEFAULT 0,
    login_streak_bonus INTEGER DEFAULT 0,
    content_bonus INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ruby transactions table
CREATE TABLE ruby_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    transaction_type ruby_transaction_type NOT NULL,
    description TEXT,
    
    -- Reference tracking
    reference_id UUID,
    reference_type TEXT,
    
    -- Metadata
    campaign_id TEXT,
    admin_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Referral rewards table
CREATE TABLE referral_rewards (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    referral_id UUID NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
    ruby_amount INTEGER NOT NULL,
    milestone_type TEXT,
    status referral_reward_status DEFAULT 'pending',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    
    UNIQUE(referral_id, milestone_type)
);

-- User achievements table
CREATE TABLE user_achievements (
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
    tier_level TEXT,
    is_milestone BOOLEAN DEFAULT false,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, achievement_type, achievement_name)
);

-- Create indexes
CREATE INDEX idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX idx_referrals_code ON referrals(referral_code);
CREATE INDEX idx_referrals_status ON referrals(status);
CREATE INDEX idx_ruby_transactions_user ON ruby_transactions(user_id);
CREATE INDEX idx_ruby_transactions_type ON ruby_transactions(transaction_type);
CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);

-- Enable RLS
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies
CREATE POLICY "Users can view own referrals" ON referrals
    FOR SELECT USING (referrer_id = auth.uid() OR referred_id = auth.uid());

CREATE POLICY "Users can create referrals" ON referrals
    FOR INSERT WITH CHECK (referrer_id = auth.uid());

CREATE POLICY "Users can view own ruby balance" ON ruby_balances
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view own ruby transactions" ON ruby_transactions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view own achievements" ON user_achievements
    FOR SELECT USING (user_id = auth.uid());

-- Test the installation
INSERT INTO referrals (referrer_id, referral_code, status) 
SELECT id, 'TEST123', 'pending' 
FROM auth.users 
LIMIT 1
ON CONFLICT (referral_code) DO NOTHING;

SELECT 'Ruby Economy Schema installed successfully!' as result;