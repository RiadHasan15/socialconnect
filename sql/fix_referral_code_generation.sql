-- Fix for referral code generation issue
-- Run this to update the generate_referral_code function

-- Drop and recreate the function with better error handling
DROP FUNCTION IF EXISTS generate_referral_code(UUID);

CREATE OR REPLACE FUNCTION generate_referral_code(user_id UUID)
RETURNS TEXT AS $$
DECLARE
    code TEXT;
    attempts INTEGER := 0;
    max_attempts INTEGER := 10;
    username_prefix TEXT;
BEGIN
    LOOP
        -- Try to get username from profiles table, fallback to 'USER' if not found
        BEGIN
            SELECT COALESCE(p.username, 'USER') INTO username_prefix
            FROM profiles p 
            WHERE p.id = user_id;
        EXCEPTION
            WHEN undefined_table THEN
                username_prefix := 'USER';
            WHEN OTHERS THEN
                username_prefix := 'USER';
        END;
        
        -- If no username found, use 'USER' as default
        IF username_prefix IS NULL THEN
            username_prefix := 'USER';
        END IF;
        
        -- Generate 8-character code: username prefix + random
        code := UPPER(LEFT(username_prefix, 4) || RIGHT(gen_random_uuid()::text, 4));
        
        -- Check if code already exists
        IF NOT EXISTS (SELECT 1 FROM referrals WHERE referral_code = code) THEN
            RETURN code;
        END IF;
        
        attempts := attempts + 1;
        IF attempts >= max_attempts THEN
            -- Fallback to pure random if username-based fails
            code := UPPER('REF' || RIGHT(gen_random_uuid()::text, 5));
            IF NOT EXISTS (SELECT 1 FROM referrals WHERE referral_code = code) THEN
                RETURN code;
            END IF;
        END IF;
    END LOOP;
    
    -- Final fallback - should never reach here
    RETURN UPPER('REF' || extract(epoch from now())::text);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Test the function
DO $$
DECLARE
    test_user_id UUID;
    test_code TEXT;
BEGIN
    -- Get a test user
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Test the function
        SELECT generate_referral_code(test_user_id) INTO test_code;
        RAISE NOTICE 'Generated test referral code: %', test_code;
    ELSE
        RAISE NOTICE 'No users found for testing';
    END IF;
END $$;

SELECT 'Referral code generation function fixed!' as result;