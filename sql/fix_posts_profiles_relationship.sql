-- Fix foreign key relationship between posts and profiles tables
-- Run this in your Supabase SQL Editor

-- First, let's check the current foreign key constraints
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name='posts';

-- Check if profiles table exists and has the right structure
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Drop existing foreign key constraint if it exists
ALTER TABLE public.posts 
DROP CONSTRAINT IF EXISTS posts_user_id_fkey;

-- Add the foreign key constraint
ALTER TABLE public.posts 
ADD CONSTRAINT posts_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.profiles(id) 
ON DELETE CASCADE;

-- Test the relationship by querying posts with profiles
SELECT 
  p.id,
  p.caption,
  p.user_id,
  pr.username,
  pr.display_name
FROM posts p
LEFT JOIN profiles pr ON p.user_id = pr.id
LIMIT 5;

-- Test the exact query that getPostById uses
SELECT 
  p.*,
  pr.id as profile_id,
  pr.username,
  pr.display_name,
  pr.avatar_url,
  pr.plan,
  pr.is_creator,
  pr.monthly_subscription_price
FROM posts p
LEFT JOIN profiles pr ON p.user_id = pr.id
WHERE p.id = (SELECT id FROM posts LIMIT 1)
LIMIT 1;
