-- Test simple post insert to verify RLS policies work
-- Run this in your Supabase SQL Editor

-- First, let's check if we can insert a simple post
-- This will help us verify the RLS policies are working

-- Test 1: Check current user
SELECT auth.uid() as current_user_id;

-- Test 2: Try to insert a simple test post
INSERT INTO posts (
  user_id,
  caption,
  content_text,
  media_urls,
  media_types,
  is_premium
) VALUES (
  auth.uid(),
  'Test post from SQL',
  'Test post from SQL',
  ARRAY['https://example.com/test.jpg'],
  ARRAY['image'],
  false
) RETURNING id, caption, created_at;

-- Test 3: Check if the post was inserted
SELECT COUNT(*) as total_posts FROM posts;

-- Test 4: Check the latest posts
SELECT 
  id,
  caption,
  media_urls,
  media_types,
  created_at,
  user_id
FROM posts 
ORDER BY created_at DESC 
LIMIT 3;
