-- Diagnostic script to check referrals table and identify status column issue
-- Run this to understand what's causing the "status column does not exist" error

-- Step 1: Check if referrals table exists and show its structure
DO $$ 
BEGIN
    RAISE NOTICE '=== REFERRALS TABLE DIAGNOSTIC ===';
    
    -- Check if table exists
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'referrals' AND table_schema = 'public'
    ) THEN
        RAISE NOTICE '✓ referrals table EXISTS';
        
        -- Show all columns in the table
        RAISE NOTICE 'Current columns in referrals table:';
        PERFORM column_name || ' (' || data_type || ')' as col_info
        FROM information_schema.columns 
        WHERE table_name = 'referrals' AND table_schema = 'public'
        ORDER BY ordinal_position;
        
    ELSE
        RAISE NOTICE '✗ referrals table does NOT exist';
    END IF;
END $$;

-- Step 2: Show the actual column information
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'referrals' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 3: Check if the enums exist
SELECT 'Checking enums...' as info;

SELECT 
    typname as enum_name,
    ARRAY(
        SELECT enumlabel 
        FROM pg_enum 
        WHERE enumtypid = pg_type.oid 
        ORDER BY enumsortorder
    ) as enum_values
FROM pg_type 
WHERE typname IN ('referral_status', 'ruby_transaction_type', 'achievement_type', 'referral_reward_status');

-- Step 4: Check for any views or functions that might reference status
SELECT 'Checking for views that might reference status...' as info;

SELECT 
    schemaname, 
    viewname 
FROM pg_views 
WHERE schemaname = 'public' 
AND definition LIKE '%status%';

-- Step 5: Check for functions that might reference status
SELECT 'Checking for functions that might reference status...' as info;

SELECT 
    n.nspname as schema_name,
    p.proname as function_name,
    pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p 
JOIN pg_namespace n ON p.pronamespace = n.oid 
WHERE n.nspname = 'public' 
AND pg_get_functiondef(p.oid) LIKE '%status%'
AND pg_get_functiondef(p.oid) LIKE '%referral%';

-- Step 6: Try to identify what's causing the error
DO $$ 
DECLARE
    error_msg TEXT;
BEGIN
    RAISE NOTICE '=== TESTING STATUS COLUMN ACCESS ===';
    
    -- Try to select from status column if table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals') THEN
        BEGIN
            -- This should fail if status column doesn't exist
            PERFORM status FROM referrals LIMIT 1;
            RAISE NOTICE '✓ status column is accessible';
        EXCEPTION 
            WHEN undefined_column THEN
                RAISE NOTICE '✗ ERROR: status column does not exist in referrals table';
                error_msg := SQLERRM;
                RAISE NOTICE 'Error details: %', error_msg;
            WHEN OTHERS THEN
                error_msg := SQLERRM;
                RAISE NOTICE 'Other error accessing status column: %', error_msg;
        END;
    END IF;
END $$;

-- Step 7: Show recommendations
DO $$ 
BEGIN
    RAISE NOTICE '=== RECOMMENDATIONS ===';
    RAISE NOTICE 'Based on the diagnostic above:';
    RAISE NOTICE '1. If referrals table exists but status column is missing:';
    RAISE NOTICE '   -> Run: ALTER TABLE referrals ADD COLUMN status referral_status DEFAULT ''pending'';';
    RAISE NOTICE '2. If referrals table does not exist:';
    RAISE NOTICE '   -> Run the clean installation script';
    RAISE NOTICE '3. If enums are missing:';
    RAISE NOTICE '   -> Create the enums first, then add the column';
END $$;