-- Test query to check if posts are accessible
-- Run this in your Supabase SQL Editor

-- Check if posts exist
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
LIMIT 10;

-- Check RLS policies on posts table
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
