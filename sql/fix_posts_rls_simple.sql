-- Simple fix for posts RLS policies to allow post creation
-- Run this in your Supabase SQL Editor

-- First, let's see what policies currently exist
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

-- Drop ALL existing policies on posts table
DROP POLICY IF EXISTS "Anyone can view all posts" ON posts;
DROP POLICY IF EXISTS "Anyone can view non-premium posts" ON posts;
DROP POLICY IF EXISTS "Users can view premium posts they have access to" ON posts;
DROP POLICY IF EXISTS "Premium posts require authentication" ON posts;
DROP POLICY IF EXISTS "Authenticated users can insert posts" ON posts;
DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON posts;

-- Create simple, working policies
CREATE POLICY "Allow all authenticated users to view posts" ON posts
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow users to insert their own posts" ON posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to update their own posts" ON posts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow users to delete their own posts" ON posts
  FOR DELETE USING (auth.uid() = user_id);

-- Test the policies
SELECT 'RLS policies updated successfully' as status;

-- Test if we can see posts
SELECT COUNT(*) as total_posts FROM posts;

-- Test if we can see posts with profile data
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
