-- Test Ruby Economy System
-- Run this to verify everything is working correctly

-- Test 1: Check all tables exist
DO $$
BEGIN
    RAISE NOTICE '=== CHECKING TABLE EXISTENCE ===';
    
    -- Check core tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals') THEN
        RAISE NOTICE '✓ referrals table exists';
    ELSE
        RAISE NOTICE '✗ referrals table missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_balances') THEN
        RAISE NOTICE '✓ ruby_balances table exists';
    ELSE
        RAISE NOTICE '✗ ruby_balances table missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_transactions') THEN
        RAISE NOTICE '✓ ruby_transactions table exists';
    ELSE
        RAISE NOTICE '✗ ruby_transactions table missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_earning_tasks') THEN
        RAISE NOTICE '✓ ruby_earning_tasks table exists';
    ELSE
        RAISE NOTICE '✗ ruby_earning_tasks table missing';
    END IF;
END $$;

-- Test 2: Check functions exist
DO $$
BEGIN
    RAISE NOTICE '=== CHECKING FUNCTIONS ===';
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'generate_referral_code') THEN
        RAISE NOTICE '✓ generate_referral_code function exists';
    ELSE
        RAISE NOTICE '✗ generate_referral_code function missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'create_referral') THEN
        RAISE NOTICE '✓ create_referral function exists';
    ELSE
        RAISE NOTICE '✗ create_referral function missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'award_achievement') THEN
        RAISE NOTICE '✓ award_achievement function exists';
    ELSE
        RAISE NOTICE '✗ award_achievement function missing';
    END IF;
END $$;

-- Test 3: Test referral code generation
DO $$
DECLARE
    test_user_id UUID;
    test_code TEXT;
BEGIN
    RAISE NOTICE '=== TESTING REFERRAL CODE GENERATION ===';
    
    -- Get or create a test user
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RAISE NOTICE 'No users found - creating test scenario with random UUID';
        test_user_id := uuid_generate_v4();
    END IF;
    
    -- Test code generation
    SELECT generate_referral_code(test_user_id) INTO test_code;
    
    IF test_code IS NOT NULL AND length(test_code) > 0 THEN
        RAISE NOTICE '✓ Referral code generated successfully: %', test_code;
    ELSE
        RAISE NOTICE '✗ Failed to generate referral code';
    END IF;
END $$;

-- Test 4: Show current data counts (with error handling)
SELECT 'Current data counts:' as info;

DO $$
DECLARE
    referrals_count INTEGER := 0;
    ruby_balances_count INTEGER := 0;
    transactions_count INTEGER := 0;
    tasks_count INTEGER := 0;
    campaigns_count INTEGER := 0;
BEGIN
    -- Count with error handling
    BEGIN
        SELECT COUNT(*) INTO referrals_count FROM referrals;
    EXCEPTION WHEN undefined_table THEN
        referrals_count := -1; -- Indicates table missing
    END;
    
    BEGIN
        SELECT COUNT(*) INTO ruby_balances_count FROM ruby_balances;
    EXCEPTION WHEN undefined_table THEN
        ruby_balances_count := -1;
    END;
    
    BEGIN
        SELECT COUNT(*) INTO transactions_count FROM ruby_transactions;
    EXCEPTION WHEN undefined_table THEN
        transactions_count := -1;
    END;
    
    BEGIN
        SELECT COUNT(*) INTO tasks_count FROM ruby_earning_tasks;
    EXCEPTION WHEN undefined_table THEN
        tasks_count := -1;
    END;
    
    BEGIN
        SELECT COUNT(*) INTO campaigns_count FROM referral_campaigns;
    EXCEPTION WHEN undefined_table THEN
        campaigns_count := -1;
    END;
    
    RAISE NOTICE 'Table counts:';
    RAISE NOTICE '  referrals: % (% if missing)', referrals_count, CASE WHEN referrals_count = -1 THEN 'MISSING' ELSE 'OK' END;
    RAISE NOTICE '  ruby_balances: % (%)', ruby_balances_count, CASE WHEN ruby_balances_count = -1 THEN 'MISSING' ELSE 'OK' END;
    RAISE NOTICE '  ruby_transactions: % (%)', transactions_count, CASE WHEN transactions_count = -1 THEN 'MISSING' ELSE 'OK' END;
    RAISE NOTICE '  ruby_earning_tasks: % (%)', tasks_count, CASE WHEN tasks_count = -1 THEN 'MISSING' ELSE 'OK' END;
    RAISE NOTICE '  referral_campaigns: % (%)', campaigns_count, CASE WHEN campaigns_count = -1 THEN 'MISSING' ELSE 'OK' END;
END $$;

-- Test 5: Show sample data (with error handling)
DO $$
BEGIN
    RAISE NOTICE 'Sample referral campaigns:';
    BEGIN
        PERFORM name, description, ruby_reward_per_referral, is_active 
        FROM referral_campaigns LIMIT 3;
        RAISE NOTICE '✓ referral_campaigns table accessible';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '✗ referral_campaigns table missing';
    END;
    
    RAISE NOTICE 'Sample Ruby earning tasks:';
    BEGIN
        PERFORM name, ruby_reward, task_type, is_repeatable 
        FROM ruby_earning_tasks LIMIT 5;
        RAISE NOTICE '✓ ruby_earning_tasks table accessible';
    EXCEPTION WHEN undefined_table THEN
        RAISE NOTICE '✗ ruby_earning_tasks table missing - run complete_ruby_setup.sql first';
    END;
END $$;

-- Show actual sample data if tables exist
DO $$
DECLARE
    rec RECORD;
BEGIN
    -- Only show data if tables exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_campaigns') THEN
        RAISE NOTICE '=== SAMPLE CAMPAIGNS ===';
        FOR rec IN 
            SELECT name, ruby_reward_per_referral, is_active 
            FROM referral_campaigns 
            LIMIT 3
        LOOP
            RAISE NOTICE 'Campaign: % (% rubies, %)', rec.name, rec.ruby_reward_per_referral, 
                CASE WHEN rec.is_active THEN 'active' ELSE 'inactive' END;
        END LOOP;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ruby_earning_tasks') THEN
        RAISE NOTICE '=== SAMPLE TASKS ===';
        FOR rec IN 
            SELECT name, ruby_reward, task_type, is_repeatable 
            FROM ruby_earning_tasks 
            LIMIT 5
        LOOP
            RAISE NOTICE 'Task: % (% rubies, %, %)', rec.name, rec.ruby_reward, rec.task_type,
                CASE WHEN rec.is_repeatable THEN 'repeatable' ELSE 'one-time' END;
        END LOOP;
    END IF;
END $$;

SELECT 'Ruby Economy System Test Complete!' as result;