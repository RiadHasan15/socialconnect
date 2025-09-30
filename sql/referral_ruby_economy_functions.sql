-- Referral System & Ruby Economy Stored Procedures
-- These functions provide secure server-side business logic for referral and Ruby operations

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION generate_referral_code(user_id UUID)
RETURNS TEXT AS $$
DECLARE
    code TEXT;
    attempts INTEGER := 0;
    max_attempts INTEGER := 10;
BEGIN
    LOOP
        -- Generate 8-character code: username prefix + random
        SELECT UPPER(LEFT(COALESCE(p.username, 'USER'), 4) || RIGHT(gen_random_uuid()::text, 4)) 
        INTO code
        FROM profiles p 
        WHERE p.id = user_id;
        
        -- Check if code already exists
        IF NOT EXISTS (SELECT 1 FROM referrals WHERE referral_code = code) THEN
            RETURN code;
        END IF;
        
        attempts := attempts + 1;
        IF attempts >= max_attempts THEN
            -- Fallback to pure random if username-based fails
            code := UPPER(RIGHT(gen_random_uuid()::text, 8));
            IF NOT EXISTS (SELECT 1 FROM referrals WHERE referral_code = code) THEN
                RETURN code;
            END IF;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create referral link
CREATE OR REPLACE FUNCTION create_referral(
    referrer_user_id UUID,
    campaign_id TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    referral_code TEXT;
    result JSON;
BEGIN
    -- Check if user already has an active referral code
    SELECT r.referral_code INTO referral_code 
    FROM referrals r 
    WHERE r.referrer_id = referrer_user_id 
    AND r.status = 'pending' 
    ORDER BY r.created_at DESC 
    LIMIT 1;
    
    -- If no active referral exists, create new one
    IF referral_code IS NULL THEN
        referral_code := generate_referral_code(referrer_user_id);
        
        INSERT INTO referrals (referrer_id, referral_code, campaign_id)
        VALUES (referrer_user_id, referral_code, campaign_id);
    END IF;
    
    -- Return referral info
    SELECT json_build_object(
        'referral_code', referral_code,
        'referral_url', 'https://tip.social/signup?ref=' || referral_code,
        'campaign_id', campaign_id
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to process referral signup
CREATE OR REPLACE FUNCTION process_referral_signup(
    referral_code_input TEXT,
    new_user_id UUID,
    signup_ip_input INET DEFAULT NULL,
    user_agent_input TEXT DEFAULT NULL,
    device_fingerprint_input TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    referral_record RECORD;
    fraud_detected BOOLEAN := false;
    result JSON;
BEGIN
    -- Find referral by code
    SELECT * INTO referral_record 
    FROM referrals 
    WHERE referral_code = referral_code_input 
    AND status = 'pending';
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Invalid or expired referral code');
    END IF;
    
    -- Prevent self-referral
    IF referral_record.referrer_id = new_user_id THEN
        RETURN json_build_object('success', false, 'error', 'Cannot refer yourself');
    END IF;
    
    -- Check for fraud signals
    -- Duplicate IP check
    IF signup_ip_input IS NOT NULL AND EXISTS (
        SELECT 1 FROM referrals 
        WHERE signup_ip = signup_ip_input 
        AND created_at > NOW() - INTERVAL '24 hours'
        AND referrer_id = referral_record.referrer_id
    ) THEN
        fraud_detected := true;
        INSERT INTO referral_fraud_detection (user_id, referral_id, fraud_type, risk_score, details)
        VALUES (new_user_id, referral_record.id, 'duplicate_ip', 80, json_build_object('ip', signup_ip_input));
    END IF;
    
    -- Device fingerprint check
    IF device_fingerprint_input IS NOT NULL AND EXISTS (
        SELECT 1 FROM referrals 
        WHERE device_fingerprint = device_fingerprint_input
        AND created_at > NOW() - INTERVAL '7 days'
    ) THEN
        fraud_detected := true;
        INSERT INTO referral_fraud_detection (user_id, referral_id, fraud_type, risk_score, details)
        VALUES (new_user_id, referral_record.id, 'device_similarity', 70, json_build_object('fingerprint', device_fingerprint_input));
    END IF;
    
    -- Update referral with signup info
    UPDATE referrals 
    SET 
        referred_id = new_user_id,
        signup_ip = signup_ip_input,
        signup_user_agent = user_agent_input,
        device_fingerprint = device_fingerprint_input,
        is_valid = NOT fraud_detected,
        invalidation_reason = CASE WHEN fraud_detected THEN 'Fraud detection triggered' ELSE NULL END,
        updated_at = NOW()
    WHERE id = referral_record.id;
    
    -- Award signup bonus (small amount for signup, more for profile completion)
    IF NOT fraud_detected THEN
        INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type, reference_id)
        VALUES (referral_record.referrer_id, 10, 'earned', 'Referral signup bonus', 'referral', referral_record.id);
    END IF;
    
    RETURN json_build_object(
        'success', true, 
        'referral_id', referral_record.id,
        'fraud_detected', fraud_detected
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to complete referral (when referred user completes profile)
CREATE OR REPLACE FUNCTION complete_referral(
    referred_user_id UUID
)
RETURNS JSON AS $$
DECLARE
    referral_record RECORD;
    ruby_reward INTEGER := 40; -- Additional reward for profile completion
    result JSON;
BEGIN
    -- Find pending referral for this user
    SELECT * INTO referral_record 
    FROM referrals 
    WHERE referred_id = referred_user_id 
    AND status = 'pending'
    AND is_valid = true;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'No valid referral found');
    END IF;
    
    -- Check if profile is actually complete
    IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = referred_user_id 
        AND bio IS NOT NULL 
        AND avatar_url IS NOT NULL
    ) THEN
        RETURN json_build_object('success', false, 'error', 'Profile not complete');
    END IF;
    
    -- Update referral status
    UPDATE referrals 
    SET 
        status = 'completed',
        completed_at = NOW(),
        profile_completed_at = NOW(),
        ruby_reward_amount = ruby_reward,
        updated_at = NOW()
    WHERE id = referral_record.id;
    
    -- Award completion bonus to referrer
    INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type, reference_id)
    VALUES (referral_record.referrer_id, ruby_reward, 'earned', 'Referral completion bonus - friend completed profile', 'referral', referral_record.id);
    
    -- Award welcome bonus to referred user
    INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type, reference_id)
    VALUES (referred_user_id, 25, 'earned', 'Welcome bonus for completing profile', 'profile_completion', referral_record.id);
    
    -- Update referral reward tracking
    INSERT INTO referral_rewards (user_id, referral_id, ruby_amount, milestone_type, status)
    VALUES (referral_record.referrer_id, referral_record.id, ruby_reward, 'profile_completion', 'processed');
    
    RETURN json_build_object(
        'success', true,
        'referrer_reward', ruby_reward,
        'referred_welcome_bonus', 25
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to convert rubies to coins
CREATE OR REPLACE FUNCTION convert_rubies_to_coins(
    user_id_input UUID,
    rubies_amount INTEGER
)
RETURNS JSON AS $$
DECLARE
    user_balance INTEGER;
    conversion_rate DECIMAL(10,4);
    fee_percentage DECIMAL(5,2);
    coins_received INTEGER;
    fee_amount INTEGER;
    net_coins INTEGER;
    min_conversion INTEGER;
    result JSON;
BEGIN
    -- Get current ruby balance
    SELECT balance INTO user_balance 
    FROM ruby_balances 
    WHERE user_id = user_id_input;
    
    IF user_balance IS NULL OR user_balance < rubies_amount THEN
        RETURN json_build_object('success', false, 'error', 'Insufficient ruby balance');
    END IF;
    
    -- Get current conversion rate
    SELECT ruby_to_coin_rate, conversion_fee_percentage, minimum_conversion_amount
    INTO conversion_rate, fee_percentage, min_conversion
    FROM ruby_conversion_rates 
    WHERE is_active = true 
    ORDER BY created_at DESC 
    LIMIT 1;
    
    IF conversion_rate IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Conversion not available');
    END IF;
    
    -- Check minimum conversion amount
    IF rubies_amount < min_conversion THEN
        RETURN json_build_object('success', false, 'error', 'Amount below minimum conversion threshold');
    END IF;
    
    -- Calculate conversion
    coins_received := FLOOR(rubies_amount / conversion_rate);
    fee_amount := FLOOR(rubies_amount * fee_percentage / 100.0);
    net_coins := coins_received;
    
    IF coins_received < 1 THEN
        RETURN json_build_object('success', false, 'error', 'Conversion amount too small');
    END IF;
    
    -- Deduct rubies
    INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type)
    VALUES (user_id_input, -rubies_amount, 'conversion', 'Converted to coins', 'ruby_conversion');
    
    -- Add fee transaction if applicable
    IF fee_amount > 0 THEN
        INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type)
        VALUES (user_id_input, -fee_amount, 'spent', 'Conversion fee', 'conversion_fee');
    END IF;
    
    -- Record conversion history
    INSERT INTO ruby_conversions (user_id, rubies_amount, coins_received, conversion_rate, fee_amount)
    VALUES (user_id_input, rubies_amount, net_coins, conversion_rate, fee_amount);
    
    -- Add coins to user wallet (this would integrate with existing coin system)
    -- INSERT INTO wallets (user_id, coin_balance) 
    -- VALUES (user_id_input, net_coins) 
    -- ON CONFLICT (user_id) DO UPDATE SET coin_balance = wallets.coin_balance + net_coins;
    
    RETURN json_build_object(
        'success', true,
        'rubies_converted', rubies_amount,
        'coins_received', net_coins,
        'fee_amount', fee_amount,
        'conversion_rate', conversion_rate
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to award achievement
CREATE OR REPLACE FUNCTION award_achievement(
    user_id_input UUID,
    achievement_type_input achievement_type,
    achievement_name_input TEXT,
    ruby_reward_input INTEGER DEFAULT 0,
    description_input TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    existing_achievement RECORD;
    result JSON;
BEGIN
    -- Check if user already has this achievement
    SELECT * INTO existing_achievement 
    FROM user_achievements 
    WHERE user_id = user_id_input 
    AND achievement_type = achievement_type_input 
    AND achievement_name = achievement_name_input;
    
    IF FOUND AND existing_achievement.is_completed THEN
        RETURN json_build_object('success', false, 'error', 'Achievement already earned');
    END IF;
    
    -- Insert or update achievement
    INSERT INTO user_achievements (
        user_id, 
        achievement_type, 
        achievement_name, 
        description, 
        ruby_reward, 
        is_completed, 
        completed_at
    )
    VALUES (
        user_id_input, 
        achievement_type_input, 
        achievement_name_input, 
        description_input, 
        ruby_reward_input, 
        true, 
        NOW()
    )
    ON CONFLICT (user_id, achievement_type, achievement_name) 
    DO UPDATE SET 
        is_completed = true,
        completed_at = NOW(),
        ruby_reward = ruby_reward_input;
    
    -- Award ruby reward if applicable
    IF ruby_reward_input > 0 THEN
        INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type)
        VALUES (user_id_input, ruby_reward_input, 'earned', 'Achievement reward: ' || achievement_name_input, 'achievement');
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'achievement', achievement_name_input,
        'ruby_reward', ruby_reward_input
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to process task completion
CREATE OR REPLACE FUNCTION complete_ruby_task(
    user_id_input UUID,
    task_id_input UUID,
    progress_increment INTEGER DEFAULT 1
)
RETURNS JSON AS $$
DECLARE
    task_record RECORD;
    progress_record RECORD;
    new_progress INTEGER;
    task_completed BOOLEAN := false;
    result JSON;
BEGIN
    -- Get task details
    SELECT * INTO task_record 
    FROM ruby_earning_tasks 
    WHERE id = task_id_input AND is_active = true;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Task not found or inactive');
    END IF;
    
    -- Get or create progress record
    SELECT * INTO progress_record 
    FROM user_task_progress 
    WHERE user_id = user_id_input AND task_id = task_id_input
    AND (task_record.is_repeatable OR NOT is_completed);
    
    IF NOT FOUND THEN
        INSERT INTO user_task_progress (user_id, task_id, current_progress)
        VALUES (user_id_input, task_id_input, 0)
        RETURNING * INTO progress_record;
    END IF;
    
    -- Update progress
    new_progress := progress_record.current_progress + progress_increment;
    
    -- Check if task is completed
    IF new_progress >= task_record.required_count THEN
        task_completed := true;
        
        UPDATE user_task_progress 
        SET 
            current_progress = new_progress,
            is_completed = true,
            completed_at = NOW(),
            ruby_reward_claimed = true,
            reward_claimed_at = NOW()
        WHERE id = progress_record.id;
        
        -- Award ruby reward
        INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type, reference_id)
        VALUES (user_id_input, task_record.ruby_reward, 'earned', 'Task completed: ' || task_record.name, 'task_completion', task_id_input);
    ELSE
        UPDATE user_task_progress 
        SET current_progress = new_progress
        WHERE id = progress_record.id;
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'task_completed', task_completed,
        'new_progress', new_progress,
        'required_progress', task_record.required_count,
        'ruby_reward', CASE WHEN task_completed THEN task_record.ruby_reward ELSE 0 END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user ruby stats
CREATE OR REPLACE FUNCTION get_user_ruby_stats(user_id_input UUID)
RETURNS JSON AS $$
DECLARE
    balance_record RECORD;
    referral_stats RECORD;
    achievements_count INTEGER;
    result JSON;
BEGIN
    -- Get ruby balance
    SELECT * INTO balance_record FROM ruby_balances WHERE user_id = user_id_input;
    
    -- Get referral stats
    SELECT 
        COUNT(*) as total_referrals,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as successful_referrals,
        SUM(CASE WHEN status = 'completed' THEN ruby_reward_amount ELSE 0 END) as total_referral_rubies
    INTO referral_stats
    FROM referrals 
    WHERE referrer_id = user_id_input;
    
    -- Get achievements count
    SELECT COUNT(*) INTO achievements_count 
    FROM user_achievements 
    WHERE user_id = user_id_input AND is_completed = true;
    
    RETURN json_build_object(
        'ruby_balance', COALESCE(balance_record.balance, 0),
        'total_earned', COALESCE(balance_record.total_earned, 0),
        'total_spent', COALESCE(balance_record.total_spent, 0),
        'total_converted', COALESCE(balance_record.total_converted, 0),
        'referrals', json_build_object(
            'total', COALESCE(referral_stats.total_referrals, 0),
            'successful', COALESCE(referral_stats.successful_referrals, 0),
            'ruby_earnings', COALESCE(referral_stats.total_referral_rubies, 0)
        ),
        'achievements_completed', achievements_count
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update referral leaderboard (to be called periodically)
CREATE OR REPLACE FUNCTION update_referral_leaderboard()
RETURNS VOID AS $$
BEGIN
    -- Clear existing cache
    DELETE FROM referral_leaderboard_cache;
    
    -- Rebuild leaderboard
    INSERT INTO referral_leaderboard_cache (
        user_id, 
        total_referrals, 
        successful_referrals, 
        total_ruby_rewards,
        monthly_referrals,
        weekly_referrals
    )
    SELECT 
        r.referrer_id,
        COUNT(*) as total_referrals,
        COUNT(CASE WHEN r.status = 'completed' THEN 1 END) as successful_referrals,
        SUM(CASE WHEN r.status = 'completed' THEN r.ruby_reward_amount ELSE 0 END) as total_ruby_rewards,
        COUNT(CASE WHEN r.created_at > NOW() - INTERVAL '30 days' THEN 1 END) as monthly_referrals,
        COUNT(CASE WHEN r.created_at > NOW() - INTERVAL '7 days' THEN 1 END) as weekly_referrals
    FROM referrals r
    GROUP BY r.referrer_id
    HAVING COUNT(*) > 0
    ORDER BY successful_referrals DESC, total_ruby_rewards DESC;
    
    -- Update rankings
    UPDATE referral_leaderboard_cache 
    SET leaderboard_rank = subquery.rank
    FROM (
        SELECT user_id, ROW_NUMBER() OVER (ORDER BY successful_referrals DESC, total_ruby_rewards DESC) as rank
        FROM referral_leaderboard_cache
    ) subquery
    WHERE referral_leaderboard_cache.user_id = subquery.user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for admin to adjust ruby balance
CREATE OR REPLACE FUNCTION admin_adjust_ruby_balance(
    admin_user_id UUID,
    target_user_id UUID,
    amount_adjustment INTEGER,
    reason TEXT
)
RETURNS JSON AS $$
DECLARE
    is_admin_user BOOLEAN := false;
    result JSON;
BEGIN
    -- Verify admin privileges
    SELECT is_admin INTO is_admin_user 
    FROM profiles 
    WHERE id = admin_user_id;
    
    IF NOT is_admin_user THEN
        RETURN json_build_object('success', false, 'error', 'Admin privileges required');
    END IF;
    
    -- Create adjustment transaction
    INSERT INTO ruby_transactions (user_id, amount, transaction_type, description, reference_type, admin_notes)
    VALUES (target_user_id, amount_adjustment, 'admin_adjustment', reason, 'admin_action', 'Adjusted by admin: ' || admin_user_id);
    
    RETURN json_build_object('success', true, 'adjustment', amount_adjustment, 'reason', reason);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;