-- Ruby Economy Functions Installation
-- Run this after the clean schema installation to add business logic

-- Drop existing functions to avoid conflicts
DROP FUNCTION IF EXISTS generate_referral_code(UUID);
DROP FUNCTION IF EXISTS create_referral(UUID, TEXT);
DROP FUNCTION IF EXISTS process_referral_signup(TEXT, UUID);
DROP FUNCTION IF EXISTS convert_rubies_to_coins(UUID, INTEGER);
DROP FUNCTION IF EXISTS award_achievement(UUID, achievement_type, TEXT, INTEGER);

-- Function to generate unique referral codes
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

-- Function to create referral (matches API expectation)
CREATE OR REPLACE FUNCTION create_referral(
    referrer_user_id UUID,
    campaign_id TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    referral_code TEXT;
    result JSON;
BEGIN
    -- Generate unique referral code
    referral_code := generate_referral_code(referrer_user_id);
    
    -- Insert new referral
    INSERT INTO referrals (
        referrer_id, 
        referral_code, 
        campaign_id,
        ruby_reward_amount,
        status
    ) VALUES (
        referrer_user_id, 
        referral_code, 
        campaign_id,
        50, -- Default reward amount
        'pending'
    );
    
    -- Return result
    SELECT json_build_object(
        'referral_code', referral_code,
        'referral_url', 'https://yourapp.com/signup?ref=' || referral_code,
        'campaign_id', campaign_id
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to process referral signup
CREATE OR REPLACE FUNCTION process_referral_signup(
    p_referral_code TEXT,
    p_referred_user_id UUID
)
RETURNS JSON AS $$
DECLARE
    referral_record RECORD;
    result JSON;
BEGIN
    -- Find the referral
    SELECT * INTO referral_record 
    FROM referrals 
    WHERE referral_code = p_referral_code 
    AND status = 'pending';
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Invalid or expired referral code');
    END IF;
    
    -- Prevent self-referrals
    IF referral_record.referrer_id = p_referred_user_id THEN
        RETURN json_build_object('success', false, 'error', 'Cannot refer yourself');
    END IF;
    
    -- Update referral with referred user
    UPDATE referrals 
    SET 
        referred_id = p_referred_user_id,
        status = 'completed',
        completed_at = NOW()
    WHERE id = referral_record.id;
    
    -- Award Ruby reward to referrer
    INSERT INTO ruby_transactions (
        user_id, 
        amount, 
        transaction_type, 
        description, 
        reference_type, 
        reference_id
    ) VALUES (
        referral_record.referrer_id,
        referral_record.ruby_reward_amount,
        'earned',
        'Referral signup bonus',
        'referral',
        referral_record.id
    );
    
    -- Mark reward as processed
    UPDATE referrals 
    SET reward_processed = true, reward_processed_at = NOW()
    WHERE id = referral_record.id;
    
    RETURN json_build_object(
        'success', true, 
        'referrer_id', referral_record.referrer_id,
        'ruby_reward', referral_record.ruby_reward_amount
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to convert Rubies to coins
CREATE OR REPLACE FUNCTION convert_rubies_to_coins(
    p_user_id UUID,
    p_ruby_amount INTEGER
)
RETURNS JSON AS $$
DECLARE
    user_balance RECORD;
    conversion_rate DECIMAL;
    coins_to_add INTEGER;
    result JSON;
BEGIN
    -- Get user's Ruby balance
    SELECT * INTO user_balance 
    FROM ruby_balances 
    WHERE user_id = p_user_id;
    
    -- If no balance record exists, user has 0 Rubies
    IF user_balance IS NULL OR user_balance.balance < p_ruby_amount THEN
        RETURN json_build_object('success', false, 'error', 'Insufficient Ruby balance');
    END IF;
    
    -- Get current conversion rate (100 Rubies = 1 coin by default)
    SELECT ruby_to_coin_rate INTO conversion_rate 
    FROM ruby_conversion_rates 
    WHERE is_active = true 
    ORDER BY created_at DESC 
    LIMIT 1;
    
    IF conversion_rate IS NULL THEN
        conversion_rate := 100.0; -- Default rate
    END IF;
    
    -- Calculate coins to add
    coins_to_add := FLOOR(p_ruby_amount / conversion_rate);
    
    -- Record Ruby transaction
    INSERT INTO ruby_transactions (
        user_id, 
        amount, 
        transaction_type, 
        description
    ) VALUES (
        p_user_id,
        -p_ruby_amount, -- Negative for spending
        'conversion',
        'Converted ' || p_ruby_amount || ' Rubies to ' || coins_to_add || ' coins'
    );
    
    -- TODO: Add coins to user's wallet (integrate with existing wallet system)
    -- INSERT INTO wallet_transactions ...
    
    RETURN json_build_object(
        'success', true,
        'rubies_spent', p_ruby_amount,
        'coins_received', coins_to_add,
        'conversion_rate', conversion_rate
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to award achievement
CREATE OR REPLACE FUNCTION award_achievement(
    p_user_id UUID,
    p_achievement_type achievement_type,
    p_achievement_name TEXT,
    p_ruby_reward INTEGER DEFAULT 0
)
RETURNS JSON AS $$
DECLARE
    existing_achievement RECORD;
BEGIN
    -- Check if user already has this achievement
    SELECT * INTO existing_achievement 
    FROM user_achievements 
    WHERE user_id = p_user_id 
    AND achievement_type = p_achievement_type 
    AND achievement_name = p_achievement_name;
    
    IF FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Achievement already earned');
    END IF;
    
    -- Award the achievement
    INSERT INTO user_achievements (
        user_id,
        achievement_type,
        achievement_name,
        ruby_reward,
        is_completed,
        completed_at
    ) VALUES (
        p_user_id,
        p_achievement_type,
        p_achievement_name,
        p_ruby_reward,
        true,
        NOW()
    );
    
    -- Award Ruby reward if applicable
    IF p_ruby_reward > 0 THEN
        INSERT INTO ruby_transactions (
            user_id,
            amount,
            transaction_type,
            description,
            reference_type
        ) VALUES (
            p_user_id,
            p_ruby_reward,
            'earned',
            'Achievement reward: ' || p_achievement_name,
            'achievement'
        );
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'achievement', p_achievement_name,
        'ruby_reward', p_ruby_reward
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update ruby balances
CREATE OR REPLACE FUNCTION update_ruby_balance_on_transaction()
RETURNS TRIGGER AS $$
BEGIN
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

-- Create the trigger
DROP TRIGGER IF EXISTS update_ruby_balance_trigger ON ruby_transactions;
CREATE TRIGGER update_ruby_balance_trigger
    AFTER INSERT ON ruby_transactions
    FOR EACH ROW EXECUTE FUNCTION update_ruby_balance_on_transaction();

-- Create missing tables that weren't in the clean install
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

CREATE TABLE IF NOT EXISTS ruby_conversions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rubies_amount INTEGER NOT NULL,
    coins_received INTEGER NOT NULL,
    conversion_rate DECIMAL(10,4) NOT NULL,
    fee_amount INTEGER DEFAULT 0,
    ruby_transaction_id UUID REFERENCES ruby_transactions(id),
    coin_transaction_id UUID,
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

-- Insert default conversion rate
INSERT INTO ruby_conversion_rates (ruby_to_coin_rate, conversion_fee_percentage, minimum_conversion_amount, is_active) 
VALUES (100.0, 5.0, 100, true)
ON CONFLICT DO NOTHING;

SELECT 'Ruby Economy Functions installed successfully!' as result;