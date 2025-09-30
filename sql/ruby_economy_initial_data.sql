-- Ruby Economy Initial Data Setup
-- Run this after functions to populate essential configuration data

-- Create missing tables that weren't in the clean install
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

-- Enable RLS for new tables
ALTER TABLE ruby_earning_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_task_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_login_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_leaderboard_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_fraud_detection ENABLE ROW LEVEL SECURITY;

-- Add RLS policies for new tables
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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ruby_earning_tasks_active ON ruby_earning_tasks(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_task_progress_user ON user_task_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_task_progress_task ON user_task_progress(task_id);
CREATE INDEX IF NOT EXISTS idx_user_login_streaks_user ON user_login_streaks(user_id);
CREATE INDEX IF NOT EXISTS idx_referral_leaderboard_rank ON referral_leaderboard_cache(leaderboard_rank);
CREATE INDEX IF NOT EXISTS idx_referral_fraud_user ON referral_fraud_detection(user_id);

-- Insert referral campaigns
INSERT INTO referral_campaigns (
    id,
    name, 
    description, 
    ruby_reward_per_referral, 
    is_active
) VALUES 
(
    uuid_generate_v4(),
    'Launch Campaign',
    'Initial referral campaign for platform launch',
    50,
    true
),
(
    uuid_generate_v4(),
    'Holiday Special',
    'Double rewards for holiday referrals',
    100,
    false
) ON CONFLICT DO NOTHING;

-- Insert Ruby earning tasks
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

-- Insert achievement definitions (these would be awarded automatically)
-- Note: These are templates that the system uses to award achievements

-- Create additional Ruby conversion rates for different tiers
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

-- Test the complete system by creating a sample referral
DO $$
DECLARE
    test_user_id UUID;
    referral_result JSON;
BEGIN
    -- Get a test user (first user in the system)
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Test creating a referral link
        SELECT create_referral(test_user_id) INTO referral_result;
        RAISE NOTICE 'Sample referral created: %', referral_result;
        
        -- Test awarding an achievement
        SELECT award_achievement(
            test_user_id,
            'profile_completion',
            'Profile Master',
            25
        ) INTO referral_result;
        RAISE NOTICE 'Sample achievement awarded: %', referral_result;
    ELSE
        RAISE NOTICE 'No users found for testing - skipping sample data creation';
    END IF;
END $$;

-- Verify the installation
SELECT 
    (SELECT COUNT(*) FROM referrals) as referrals_count,
    (SELECT COUNT(*) FROM ruby_balances) as ruby_balances_count,
    (SELECT COUNT(*) FROM ruby_transactions) as ruby_transactions_count,
    (SELECT COUNT(*) FROM referral_campaigns) as campaigns_count,
    (SELECT COUNT(*) FROM ruby_earning_tasks) as tasks_count,
    (SELECT COUNT(*) FROM ruby_conversion_rates) as conversion_rates_count;

SELECT 'Ruby Economy System fully configured and ready!' as result;