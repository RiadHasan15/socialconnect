-- Fix RLS policies for posts table to allow feed access
-- Run this in your Supabase SQL Editor

-- First, let's check current policies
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
WHERE tablename = 'posts';

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Anyone can view non-premium posts" ON posts;
DROP POLICY IF EXISTS "Users can view premium posts they have access to" ON posts;
DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON posts;

-- Create more permissive policies for feed access
CREATE POLICY "Anyone can view all posts" ON posts
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert posts" ON posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own posts" ON posts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts" ON posts
  FOR DELETE USING (auth.uid() = user_id);

-- Test the policies by checking if we can select posts
SELECT COUNT(*) as total_posts FROM posts;

-- Check if we can see posts with profile data
SELECT 
  p.id,
  p.caption,
  p.media_urls,
  p.media_types,
  p.is_premium,
  p.created_at,
  p.user_id,
  pr.username,
  pr.display_name
FROM posts p
LEFT JOIN profiles pr ON p.user_id = pr.id
ORDER BY p.created_at DESC
LIMIT 5;
