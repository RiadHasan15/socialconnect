-- Step-by-step Ruby Economy Schema Setup
-- Run each section individually to identify any issues

-- Step 1: Create Extensions (safe to run multiple times)
DO $$ 
BEGIN
    -- Enable necessary extensions
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    RAISE NOTICE 'Extensions created successfully';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Extension creation failed: %', SQLERRM;
END $$;

-- Step 2: Create Enums
DO $$ 
BEGIN
    -- Create enums if they don't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'referral_status') THEN
        CREATE TYPE referral_status AS ENUM ('pending', 'completed', 'invalid', 'expired');
        RAISE NOTICE 'referral_status enum created';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ruby_transaction_type') THEN
        CREATE TYPE ruby_transaction_type AS ENUM ('earned', 'spent', 'refund', 'bonus', 'conversion', 'admin_adjustment');
        RAISE NOTICE 'ruby_transaction_type enum created';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'achievement_type') THEN
        CREATE TYPE achievement_type AS ENUM ('referral_milestone', 'ruby_milestone', 'profile_completion', 'content_creation', 'login_streak', 'purchase_bonus');
        RAISE NOTICE 'achievement_type enum created';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'referral_reward_status') THEN
        CREATE TYPE referral_reward_status AS ENUM ('pending', 'processed', 'cancelled');
        RAISE NOTICE 'referral_reward_status enum created';
    END IF;
    
    RAISE NOTICE 'All enums created successfully';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Enum creation failed: %', SQLERRM;
END $$;

-- Step 3: Create Core Tables
DO $$ 
BEGIN
    -- Check if auth.users exists (required dependency)
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
        RAISE EXCEPTION 'auth.users table does not exist. Please ensure Supabase auth is set up.';
    END IF;
    
    RAISE NOTICE 'auth.users table exists, proceeding with table creation...';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Dependency check failed: %', SQLERRM;
END $$;

-- Create referrals table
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

-- Test the referrals table
DO $$ 
BEGIN
    -- Test that we can reference the status column
    PERFORM status FROM referrals LIMIT 0;
    RAISE NOTICE 'referrals table created successfully with status column';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'referrals table creation failed: %', SQLERRM;
END $$;