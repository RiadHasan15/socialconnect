-- Fix RLS policies for profiles table to allow feed access
-- Run this in your Supabase SQL Editor

-- Check current RLS status on profiles table
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'profiles';

-- Check current policies on profiles table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'profiles';

-- Drop existing restrictive policies on profiles
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Create more permissive policies for profiles
CREATE POLICY "Anyone can view all profiles" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Test the profiles access
SELECT COUNT(*) as total_profiles FROM profiles;

-- Test the join query that the feed uses
SELECT 
  p.id,
  p.caption,
  p.media_urls,
  p.media_types,
  p.is_premium,
  p.created_at,
  p.user_id,
  pr.username,
  pr.display_name,
  pr.avatar_url,
  pr.plan
FROM posts p
LEFT JOIN profiles pr ON p.user_id = pr.id
ORDER BY p.created_at DESC
LIMIT 5;
