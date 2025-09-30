-- Step-by-step fix for referrals table status column issue
-- Run each section individually based on your diagnostic results

-- SCENARIO 1: Table exists but status column is missing
-- First, check if this is the case by running the diagnostic script

-- Step 1a: Create the enum if it doesn't exist
CREATE TYPE referral_status AS ENUM ('pending', 'completed', 'invalid', 'expired');

-- Step 1b: Add the missing status column
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS status referral_status DEFAULT 'pending';

-- Step 1c: Update any NULL values
UPDATE referrals SET status = 'pending' WHERE status IS NULL;

-- SCENARIO 2: Table doesn't exist - create it properly
-- Use this if diagnostic shows table doesn't exist

CREATE TABLE IF NOT EXISTS referrals (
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

-- SCENARIO 3: Enum exists but column has wrong type
-- Use if status column exists but has wrong data type (e.g., TEXT instead of referral_status)

-- Step 3a: Drop the constraint if it exists
ALTER TABLE referrals DROP CONSTRAINT IF EXISTS referrals_status_check;

-- Step 3b: Change column type (this will only work if current values are compatible)
-- ALTER TABLE referrals ALTER COLUMN status TYPE referral_status USING status::referral_status;

-- SCENARIO 4: Complete reset (use with caution - will lose data)
-- Only use if other methods fail and you're okay losing referral data

-- DROP TABLE IF EXISTS referrals CASCADE;
-- Then run SCENARIO 2

-- Test the fix
DO $$ 
BEGIN
    -- Test that we can now access the status column
    PERFORM status FROM referrals LIMIT 1;
    RAISE NOTICE '✅ SUCCESS: status column is now accessible';
EXCEPTION 
    WHEN undefined_column THEN
        RAISE NOTICE '❌ FAILED: status column still does not exist';
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  WARNING: Other error: %', SQLERRM;
END $$;

-- Show final table structure
SELECT 'Final referrals table structure:' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'referrals' AND table_schema = 'public'
ORDER BY ordinal_position;