-- Fix for visitor tracking admin policies
-- This ensures the is_admin column exists in profiles table

-- Add is_admin column to profiles table if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- Create index for better performance on admin queries
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON profiles(is_admin);

-- Update the visitor tracking policies to use is_admin instead of role
-- (This is already fixed in the main SQL file, but keeping this for reference)

-- Verify the column exists
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'profiles' AND column_name = 'is_admin';

-- Check if any admins exist
SELECT COUNT(*) as admin_count FROM profiles WHERE is_admin = true;
