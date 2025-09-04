-- Temporarily disable RLS on posts table for testing
-- Run this in your Supabase SQL Editor

-- Check current RLS status
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'posts';

-- Temporarily disable RLS (for testing only)
ALTER TABLE posts DISABLE ROW LEVEL SECURITY;

-- Test if we can now see posts
SELECT COUNT(*) as total_posts FROM posts;

-- Check posts with profile data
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

-- IMPORTANT: Re-enable RLS after testing
-- ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
