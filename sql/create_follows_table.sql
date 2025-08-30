-- Create follows table for follow/unfollow functionality
-- Run this in Supabase SQL Editor

-- Create follows table
CREATE TABLE IF NOT EXISTS follows (
  id bigserial primary key,
  follower_id bigint references users(id) on delete cascade,
  following_id bigint references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(follower_id, following_id),
  constraint no_self_follow check (follower_id != following_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id);

-- Enable Row Level Security
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view their own follows" ON follows;
DROP POLICY IF EXISTS "Users can insert their own follows" ON follows;
DROP POLICY IF EXISTS "Users can delete their own follows" ON follows;

-- Create RLS policies for follows table

-- Policy: Users can only see follows where they are the follower or being followed
CREATE POLICY "Users can view their own follows" ON follows
FOR SELECT USING (
  auth.uid()::text = follower_id::text OR 
  auth.uid()::text = following_id::text
);

-- Policy: Users can only follow/unfollow themselves (insert their own follows)
CREATE POLICY "Users can insert their own follows" ON follows
FOR INSERT WITH CHECK (auth.uid()::text = follower_id::text);

-- Policy: Users can only delete their own follows (unfollow)
CREATE POLICY "Users can delete their own follows" ON follows
FOR DELETE USING (auth.uid()::text = follower_id::text);

-- Grant permissions
GRANT ALL ON follows TO authenticated;
GRANT ALL ON follows TO service_role;

-- Add sample data (optional - remove in production)
-- INSERT INTO follows (follower_id, following_id) VALUES 
-- (1, 2),
-- (1, 3),
-- (2, 1),
-- (3, 1),
-- (3, 2);
