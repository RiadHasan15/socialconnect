-- Add missing columns to ruby_balances table to match the expected interface

ALTER TABLE public.ruby_balances 
  ADD COLUMN IF NOT EXISTS total_spent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_converted INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS profile_bonus INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS login_streak_bonus INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS content_bonus INTEGER DEFAULT 0;

-- Update any existing records to have default values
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