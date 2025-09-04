-- Create posts table with proper structure
-- Run this in your Supabase SQL Editor

-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS public.posts CASCADE;

-- Create the posts table with all necessary columns
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  caption TEXT,
  content_text TEXT,
  media_urls TEXT[] DEFAULT '{}',
  media_types TEXT[] DEFAULT '{}',
  is_premium BOOLEAN DEFAULT FALSE,
  location TEXT,
  hashtags TEXT[] DEFAULT '{}',
  scheduled_at TIMESTAMPTZ,
  pay_per_post_price NUMERIC,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  tips_count INTEGER DEFAULT 0,
  tips_amount NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view non-premium posts" ON public.posts
  FOR SELECT USING (is_premium = FALSE);

CREATE POLICY "Users can view premium posts they have access to" ON public.posts
  FOR SELECT USING (
    is_premium = TRUE AND (
      auth.uid() = user_id OR
      EXISTS(
        SELECT 1 FROM subscriptions 
        WHERE subscriber_id = auth.uid() 
        AND creator_id = posts.user_id 
        AND status = 'active'
      )
    )
  );

CREATE POLICY "Users can insert their own posts" ON public.posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own posts" ON public.posts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts" ON public.posts
  FOR DELETE USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON public.posts TO authenticated;
GRANT SELECT ON public.posts TO anon;

-- Create indexes for better performance
CREATE INDEX idx_posts_user_id ON public.posts(user_id);
CREATE INDEX idx_posts_created_at ON public.posts(created_at DESC);
CREATE INDEX idx_posts_is_premium ON public.posts(is_premium);
CREATE INDEX idx_posts_hashtags ON public.posts USING GIN(hashtags);

-- Verify table creation
SELECT 
  table_name, 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'posts' 
  AND table_schema = 'public'
ORDER BY ordinal_position;
