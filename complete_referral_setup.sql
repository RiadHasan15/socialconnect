-- Complete Referral System Setup Script
-- Run this script in your Supabase SQL editor to set up the referral system

-- 1. Create referrals table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  referral_code TEXT NOT NULL UNIQUE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'invalid', 'expired')),
  completed_at TIMESTAMPTZ,
  ruby_reward_amount INTEGER DEFAULT 300,
  reward_processed BOOLEAN DEFAULT false,
  reward_processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent self-referrals
  CONSTRAINT no_self_referral CHECK (referrer_id != referred_id)
);

-- 2. Create ruby_balances table if it doesn't exist (with all required columns)
CREATE TABLE IF NOT EXISTS public.ruby_balances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  balance INTEGER DEFAULT 0,
  total_earned INTEGER DEFAULT 0,
  total_spent INTEGER DEFAULT 0,
  total_converted INTEGER DEFAULT 0,
  referral_bonus INTEGER DEFAULT 0,
  profile_bonus INTEGER DEFAULT 0,
  login_streak_bonus INTEGER DEFAULT 0,
  content_bonus INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Add missing columns to existing ruby_balances table (if it already exists)
ALTER TABLE public.ruby_balances 
  ADD COLUMN IF NOT EXISTS total_spent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_converted INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS profile_bonus INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS login_streak_bonus INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS content_bonus INTEGER DEFAULT 0;

-- 4. Update any existing records to have default values
UPDATE public.ruby_balances 
SET 
  total_spent = COALESCE(total_spent, 0),
  total_converted = COALESCE(total_converted, 0),
  profile_bonus = COALESCE(profile_bonus, 0),
  login_streak_bonus = COALESCE(login_streak_bonus, 0),
  content_bonus = COALESCE(content_bonus, 0)
WHERE 
  total_spent IS NULL 
  OR total_converted IS NULL 
  OR profile_bonus IS NULL 
  OR login_streak_bonus IS NULL 
  OR content_bonus IS NULL;

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON public.referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_ruby_balances_user_id ON public.ruby_balances(user_id);

-- 6. Enable RLS (Row Level Security)
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ruby_balances ENABLE ROW LEVEL SECURITY;

-- 7. Create RLS policies for referrals
DROP POLICY IF EXISTS "Users can view own referrals" ON public.referrals;
CREATE POLICY "Users can view own referrals" ON public.referrals
  FOR SELECT USING (auth.uid() = referrer_id);

DROP POLICY IF EXISTS "Users can insert own referrals" ON public.referrals;
CREATE POLICY "Users can insert own referrals" ON public.referrals
  FOR INSERT WITH CHECK (auth.uid() = referrer_id);

DROP POLICY IF EXISTS "Users can update own referrals" ON public.referrals;
CREATE POLICY "Users can update own referrals" ON public.referrals
  FOR UPDATE USING (auth.uid() = referrer_id);

-- 8. Create RLS policies for ruby_balances
DROP POLICY IF EXISTS "Users can view own balance" ON public.ruby_balances;
CREATE POLICY "Users can view own balance" ON public.ruby_balances
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own balance" ON public.ruby_balances;
CREATE POLICY "Users can update own balance" ON public.ruby_balances
  FOR ALL USING (auth.uid() = user_id);

-- 9. Create function to generate referral codes
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  exists_check INTEGER;
BEGIN
  LOOP
    -- Generate a random 8-character code
    code := upper(substring(encode(gen_random_bytes(6), 'base64') from 1 for 8));
    -- Remove any non-alphanumeric characters
    code := regexp_replace(code, '[^A-Z0-9]', '', 'g');
    -- Ensure it's 8 characters
    IF length(code) >= 8 THEN
      code := substring(code from 1 for 8);
      -- Check if code already exists
      SELECT COUNT(*) INTO exists_check FROM public.referrals WHERE referral_code = code;
      IF exists_check = 0 THEN
        RETURN code;
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 10. Test the setup by creating a sample ruby balance for verification
-- This will help verify the ruby balance API works
DO $$
BEGIN
  -- Only create if the current user has an ID (this will be safe to run)
  IF EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN
    INSERT INTO public.ruby_balances (user_id, balance, total_earned, referral_bonus)
    SELECT 
      id, 
      1000, -- Set initial balance to 1000 for testing
      1000, -- Total earned
      0     -- Referral bonus
    FROM auth.users 
    WHERE id NOT IN (SELECT user_id FROM public.ruby_balances)
    LIMIT 1;
  END IF;
END $$;

-- Success message
SELECT 'Referral system setup complete! 🎉' as message;