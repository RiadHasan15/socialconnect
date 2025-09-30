-- Complete Ruby Economy Setup - All Missing Tables
-- Run this to ensure ALL tables exist before testing

-- Create all missing tables that might not have been created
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

CREATE TABLE IF NOT EXISTS referral_campaigns (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    ruby_reward_per_referral INTEGER DEFAULT 50,
    bonus_multiplier DECIMAL(3,2) DEFAULT 1.0,
    max_referrals_per_user INTEGER,
    start_date TIMESTAMPTZ DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ruby_conversion_rates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    ruby_to_coin_rate DECIMAL(10,4) NOT NULL,
    conversion_fee_percentage DECIMAL(5,2) DEFAULT 0,
    minimum_conversion_amount INTEGER DEFAULT 100,
    maximum_daily_conversion INTEGER,
    admin_set_by UUID REFERENCES auth.users(id),
    is_active BOOLEAN DEFAULT true,
    effective_from TIMESTAMPTZ DEFAULT NOW(),
    effective_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for all tables
ALTER TABLE ruby_earning_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_task_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_login_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_leaderboard_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_fraud_detection ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruby_conversion_rates ENABLE ROW LEVEL SECURITY;

-- Create basic RLS policies
CREATE POLICY "Anyone can view ruby earning tasks" ON ruby_earning_tasks
    FOR SELECT USING (true);

CREATE POLICY "Users can view own task progress" ON user_task_progress
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own task progress" ON user_task_progress
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can view own login streaks" ON user_login_streaks
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can view leaderboard" ON referral_leaderboard_cache
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view referral campaigns" ON referral_campaigns
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view conversion rates" ON ruby_conversion_rates
    FOR SELECT USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ruby_earning_tasks_active ON ruby_earning_tasks(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_task_progress_user ON user_task_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_task_progress_task ON user_task_progress(task_id);
CREATE INDEX IF NOT EXISTS idx_user_login_streaks_user ON user_login_streaks(user_id);
CREATE INDEX IF NOT EXISTS idx_referral_leaderboard_rank ON referral_leaderboard_cache(leaderboard_rank);
CREATE INDEX IF NOT EXISTS idx_referral_fraud_user ON referral_fraud_detection(user_id);
CREATE INDEX IF NOT EXISTS idx_referral_campaigns_active ON referral_campaigns(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_ruby_conversion_rates_active ON ruby_conversion_rates(is_active) WHERE is_active = true;

-- Insert essential data
INSERT INTO referral_campaigns (
    name, 
    description, 
    ruby_reward_per_referral, 
    is_active
) VALUES 
(
    'Launch Campaign',
    'Initial referral campaign for platform launch',
    50,
    true
),
(
    'Holiday Special',
    'Double rewards for holiday referrals',
    100,
    false
) ON CONFLICT DO NOTHING;

INSERT INTO ruby_earning_tasks (
    name, 
    description, 
    ruby_reward, 
    task_type, 
    required_count, 
    is_repeatable,
    is_active
) VALUES
('Complete Profile', 'Fill out your bio and add profile picture', 25, 'profile_completion', 1, false, true),
('First Post', 'Create your first post on the platform', 15, 'first_post', 1, false, true),
('Follow 5 Users', 'Follow 5 creators to discover content', 10, 'follow_users', 5, false, true),
('Upload Profile Picture', 'Add a profile picture to your account', 5, 'profile_picture', 1, false, true),
('Daily Login', 'Login to your account daily', 2, 'daily_login', 1, true, true),
('Invite Friend', 'Invite a friend who completes their profile', 50, 'referral', 1, true, true),
('First Comment', 'Leave your first comment on a post', 5, 'first_comment', 1, false, true),
('Share Post', 'Share a post to social media', 3, 'share_post', 1, true, true)
ON CONFLICT DO NOTHING;

INSERT INTO ruby_conversion_rates (
    ruby_to_coin_rate, 
    conversion_fee_percentage, 
    minimum_conversion_amount, 
    is_active,
    effective_from
) VALUES 
(100.0, 5.0, 100, true, NOW()), -- Default: 100 Rubies = 1 coin
(90.0, 3.0, 500, false, NOW()), -- Premium rate (not active by default)
(80.0, 2.0, 1000, false, NOW()) -- VIP rate (not active by default)
ON CONFLICT DO NOTHING;

-- Verify all tables now exist
DO $$
DECLARE
    missing_tables TEXT[] := ARRAY[]::TEXT[];
BEGIN
    -- Check each required table
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals') THEN
        missing_tables := array_append(missing_tables, 'referrals');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_balances') THEN
        missing_tables := array_append(missing_tables, 'ruby_balances');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_transactions') THEN
        missing_tables := array_append(missing_tables, 'ruby_transactions');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_earning_tasks') THEN
        missing_tables := array_append(missing_tables, 'ruby_earning_tasks');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_campaigns') THEN
        missing_tables := array_append(missing_tables, 'referral_campaigns');
    END IF;
    
    IF array_length(missing_tables, 1) > 0 THEN
        RAISE NOTICE 'Missing tables: %', array_to_string(missing_tables, ', ');
    ELSE
        RAISE NOTICE '✅ All required tables exist!';
    END IF;
END $$;

SELECT 'Complete Ruby Economy Setup finished!' as result;