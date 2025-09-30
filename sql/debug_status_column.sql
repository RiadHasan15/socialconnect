-- Simplified test to isolate the "status" column error
-- Run this step by step to identify the exact issue

-- Step 1: Check if the enum exists and create it
DO $$ 
BEGIN
    RAISE NOTICE 'Creating referral_status enum...';
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'referral_status') THEN
        CREATE TYPE referral_status AS ENUM ('pending', 'completed', 'invalid', 'expired');
        RAISE NOTICE 'referral_status enum created successfully';
    ELSE
        RAISE NOTICE 'referral_status enum already exists';
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error creating referral_status enum: %', SQLERRM;
END $$;

-- Step 2: Check if referrals table exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals' AND table_schema = 'public') THEN
        RAISE NOTICE 'referrals table already exists';
        -- Check if status column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'referrals' AND column_name = 'status' AND table_schema = 'public') THEN
            RAISE NOTICE 'status column exists in referrals table';
        ELSE
            RAISE NOTICE 'status column does NOT exist in referrals table';
        END IF;
    ELSE
        RAISE NOTICE 'referrals table does not exist';
    END IF;
END $$;

-- Step 3: Try to create a minimal referrals table
DO $$ 
BEGIN
    RAISE NOTICE 'Attempting to create referrals table...';
    
    CREATE TABLE IF NOT EXISTS referrals_test (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        referrer_id UUID NOT NULL,
        referral_code TEXT NOT NULL UNIQUE,
        status referral_status DEFAULT 'pending',
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    
    RAISE NOTICE 'referrals_test table created successfully';
    
    -- Test selecting from the status column
    PERFORM status FROM referrals_test LIMIT 1;
    RAISE NOTICE 'status column accessible in referrals_test table';
    
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error with referrals_test table: %', SQLERRM;
END $$;

-- Step 4: Check for any existing problematic queries or views
DO $$ 
DECLARE
    rec RECORD;
BEGIN
    RAISE NOTICE 'Checking for views or functions that might reference status column...';
    
    -- Check for views
    FOR rec IN 
        SELECT schemaname, viewname 
        FROM pg_views 
        WHERE schemaname = 'public' 
    LOOP
        RAISE NOTICE 'Found view: %.%', rec.schemaname, rec.viewname;
    END LOOP;
    
    -- Check for functions
    FOR rec IN 
        SELECT n.nspname, p.proname 
        FROM pg_proc p 
        JOIN pg_namespace n ON p.pronamespace = n.oid 
        WHERE n.nspname = 'public'
    LOOP
        RAISE NOTICE 'Found function: %.%', rec.nspname, rec.proname;
    END LOOP;
    
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error checking existing objects: %', SQLERRM;
END $$;