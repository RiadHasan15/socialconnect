-- Simple Referrals Table Setup
-- This creates a minimal referrals table to get the system working

-- Create referrals table if it doesn't exist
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

-- Create ruby_balances table if it doesn't exist (simplified version)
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

-- Add missing columns to existing ruby_balances table
ALTER TABLE public.ruby_balances 
  ADD COLUMN IF NOT EXISTS total_spent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_converted INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS profile_bonus INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS login_streak_bonus INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS content_bonus INTEGER DEFAULT 0;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON public.referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_ruby_balances_user_id ON public.ruby_balances(user_id);

-- Enable RLS (Row Level Security)
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ruby_balances ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for referrals
DROP POLICY IF EXISTS "Users can view own referrals" ON public.referrals;
CREATE POLICY "Users can view own referrals" ON public.referrals
  FOR SELECT USING (auth.uid() = referrer_id);

DROP POLICY IF EXISTS "Users can insert own referrals" ON public.referrals;
CREATE POLICY "Users can insert own referrals" ON public.referrals
  FOR INSERT WITH CHECK (auth.uid() = referrer_id);

DROP POLICY IF EXISTS "Users can update own referrals" ON public.referrals;
CREATE POLICY "Users can update own referrals" ON public.referrals
  FOR UPDATE USING (auth.uid() = referrer_id);

-- Create RLS policies for ruby_balances
DROP POLICY IF EXISTS "Users can view own balance" ON public.ruby_balances;
CREATE POLICY "Users can view own balance" ON public.ruby_balances
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own balance" ON public.ruby_balances;
CREATE POLICY "Users can update own balance" ON public.ruby_balances
  FOR ALL USING (auth.uid() = user_id);

-- Create function to generate referral codes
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