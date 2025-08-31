-- ========================================
-- FIX FOR: Add updated_at field to profiles table
-- ========================================
--
-- This fixes the "no field updated_at" error when updating social links
-- Execute this SQL in your Supabase Dashboard > SQL Editor
-- ========================================

-- Add updated_at column to profiles table if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Create a function to automatically update the updated_at field
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;

-- Create trigger to automatically update updated_at on profile updates
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Set initial updated_at values for existing records
UPDATE profiles SET updated_at = created_at WHERE updated_at IS NULL;

-- ========================================
-- VERIFICATION QUERIES
-- ========================================
-- Run these after applying the fix to verify:

-- Check if updated_at column exists
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'profiles' AND column_name = 'updated_at';

-- Check if trigger exists
SELECT trigger_name, event_manipulation, action_timing, action_statement
FROM information_schema.triggers 
WHERE trigger_name = 'update_profiles_updated_at';

-- Test update (replace YOUR_USER_ID with actual user ID)
-- UPDATE profiles SET bio = bio WHERE id = 'YOUR_USER_ID';
-- SELECT updated_at FROM profiles WHERE id = 'YOUR_USER_ID';
