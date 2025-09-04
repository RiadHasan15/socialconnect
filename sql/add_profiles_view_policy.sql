-- Simple fix: Just add the missing policy for viewing profiles
-- Run this in your Supabase SQL Editor

-- Check if the policy already exists
SELECT policyname 
FROM pg_policies 
WHERE tablename = 'profiles' AND policyname = 'Anyone can view all profiles';

-- Add the policy only if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Anyone can view all profiles') THEN
        CREATE POLICY "Anyone can view all profiles" ON profiles
          FOR SELECT USING (true);
        RAISE NOTICE 'Policy "Anyone can view all profiles" created successfully';
    ELSE
        RAISE NOTICE 'Policy "Anyone can view all profiles" already exists';
    END IF;
END $$;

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
