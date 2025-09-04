-- Add embed_url column to posts table
-- Run this in your Supabase SQL Editor

-- Add the embed_url column to the posts table
ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS embed_url TEXT;

-- Update the SupabasePost interface to include embed_url
-- This will be handled in the TypeScript code

-- Test the column addition
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'posts' 
  AND table_schema = 'public'
  AND column_name = 'embed_url';

-- Check if we can now query posts with embed_url
SELECT 
  id,
  caption,
  embed_url,
  is_premium,
  pay_per_post_price,
  created_at
FROM posts 
LIMIT 5;
