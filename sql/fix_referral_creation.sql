-- Simplified referral creation function
-- Run this to fix the referral creation issue

-- Drop and recreate with better error handling
DROP FUNCTION IF EXISTS create_referral(UUID, TEXT);

CREATE OR REPLACE FUNCTION create_referral(
    referrer_user_id UUID,
    campaign_id TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    referral_code TEXT;
    result JSON;
    retry_count INTEGER := 0;
    max_retries INTEGER := 5;
BEGIN
    LOOP
        -- Generate unique referral code with retry logic
        BEGIN
            referral_code := generate_referral_code(referrer_user_id);
            
            -- Ensure we got a valid code
            IF referral_code IS NULL OR referral_code = '' THEN
                RAISE EXCEPTION 'Failed to generate referral code';
            END IF;
            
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
            
            -- If we get here, insertion was successful
            EXIT;
            
        EXCEPTION
            WHEN unique_violation THEN
                -- Referral code already exists, try again
                retry_count := retry_count + 1;
                IF retry_count >= max_retries THEN
                    RETURN json_build_object(
                        'success', false, 
                        'error', 'Failed to generate unique referral code after ' || max_retries || ' attempts'
                    );
                END IF;
                -- Continue loop to try again
            WHEN OTHERS THEN
                -- Other error occurred
                RETURN json_build_object(
                    'success', false, 
                    'error', 'Failed to create referral: ' || SQLERRM
                );
        END;
    END LOOP;
    
    -- Return success result
    SELECT json_build_object(
        'success', true,
        'referral_code', referral_code,
        'referral_url', 'https://yourapp.com/signup?ref=' || referral_code,
        'campaign_id', campaign_id,
        'ruby_reward', 50
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Test the fixed function
DO $$
DECLARE
    test_user_id UUID;
    referral_result JSON;
BEGIN
    -- Get a test user
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Test creating a referral
        SELECT create_referral(test_user_id) INTO referral_result;
        RAISE NOTICE 'Test referral result: %', referral_result;
    ELSE
        RAISE NOTICE 'No users found for testing';
    END IF;
END $$;

SELECT 'Referral creation function fixed!' as result;