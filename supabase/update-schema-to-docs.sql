-- ========================================
-- 🔄 DATABASE SCHEMA UPDATE SCRIPT
-- ========================================
-- This script updates the actual database to match PROJECT_SCHEMA.md
-- Run this in Supabase SQL Editor to align schema with documentation

-- First, let's check what tables currently exist and add missing columns/tables

-- ========================================
-- 1. Update profiles table to match users schema
-- ========================================

-- Add missing columns to profiles table if they don't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS banner_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pronouns text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_creator boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS monthly_subscription_price numeric;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS subscription_revenue numeric DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS coin_balance integer DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS joined_at timestamptz DEFAULT now();
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_seen timestamptz;

-- Add unique constraints if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'profiles' AND constraint_name = 'profiles_username_key') THEN
        ALTER TABLE profiles ADD CONSTRAINT profiles_username_key UNIQUE (username);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'profiles' AND constraint_name = 'profiles_email_key') THEN
        ALTER TABLE profiles ADD CONSTRAINT profiles_email_key UNIQUE (email);
    END IF;
END $$;

-- ========================================
-- 2. Create missing social links table
-- ========================================

CREATE TABLE IF NOT EXISTS user_social_links (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  instagram text,
  tiktok text,
  youtube text,
  twitter text
);

-- ========================================
-- 3. Create missing user interests table
-- ========================================

CREATE TABLE IF NOT EXISTS user_interests (
  user_id uuid references profiles(id) on delete cascade,
  interest text,
  primary key (user_id, interest)
);

-- ========================================
-- 4. Update posts table to match schema
-- ========================================

-- Add missing columns to posts table
ALTER TABLE posts ADD COLUMN IF NOT EXISTS creator_id uuid REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS caption text;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_url text;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS embed_url text;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS content_type text DEFAULT 'free';
ALTER TABLE posts ADD COLUMN IF NOT EXISTS pay_per_post_price numeric;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE posts ADD COLUMN IF NOT EXISTS likes integer DEFAULT 0;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS comments integer DEFAULT 0;

-- ========================================
-- 5. Create missing post interests table
-- ========================================

CREATE TABLE IF NOT EXISTS post_interests (
  post_id bigint references posts(id) on delete cascade,
  interest text,
  primary key (post_id, interest)
);

-- ========================================
-- 6. Update subscriptions table
-- ========================================

ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS subscriber_id uuid REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS creator_id uuid REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS plan text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS price numeric;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS started_at timestamptz DEFAULT now();
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS auto_renew boolean DEFAULT true;

-- ========================================
-- 7. Update transactions table
-- ========================================

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS sender_id uuid REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS recipient_id uuid REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS amount numeric NOT NULL DEFAULT 0;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD';
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS type text; -- 'tip', 'subscription', 'pay-per-post'
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS status text DEFAULT 'completed';
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS metadata jsonb;

-- ========================================
-- 8. Create missing tips table
-- ========================================

CREATE TABLE IF NOT EXISTS tips (
  id bigserial primary key,
  sender_id uuid references profiles(id) on delete set null,
  recipient_id uuid references profiles(id) on delete set null,
  amount numeric not null,
  message text,
  created_at timestamptz not null default now()
);

-- ========================================
-- 9. Update conversations and messages tables
-- ========================================

ALTER TABLE conversations ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS is_locked boolean DEFAULT false;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS required_plan text;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS unlock_price numeric;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS reason text;

-- Create conversation participants table
CREATE TABLE IF NOT EXISTS conversation_participants (
  conversation_id bigint references conversations(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  is_online boolean default false,
  last_seen timestamptz,
  primary key (conversation_id, user_id)
);

-- Update messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS conversation_id bigint REFERENCES conversations(id) ON DELETE CASCADE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS sender_id uuid REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS type text DEFAULT 'text';
ALTER TABLE messages ADD COLUMN IF NOT EXISTS content text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_url text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS timestamp timestamptz DEFAULT now();
ALTER TABLE messages ADD COLUMN IF NOT EXISTS status text DEFAULT 'sent';
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_edited boolean DEFAULT false;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_message_id bigint REFERENCES messages(id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS tip_amount numeric;

-- ========================================
-- 10. Create missing tables for other features
-- ========================================

-- Post purchases table
CREATE TABLE IF NOT EXISTS post_purchases (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  post_id bigint references posts(id) on delete cascade,
  amount numeric not null,
  purchased_at timestamptz not null default now(),
  unique(user_id, post_id)
);

-- Post likes table
CREATE TABLE IF NOT EXISTS post_likes (
  user_id uuid references profiles(id) on delete cascade,
  post_id bigint references posts(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, post_id)
);

-- Post comments table
CREATE TABLE IF NOT EXISTS post_comments (
  id bigserial primary key,
  post_id bigint references posts(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Follows table
CREATE TABLE IF NOT EXISTS follows (
  follower_id uuid references profiles(id) on delete cascade,
  following_id uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_id, following_id)
);

-- Creator verifications table
CREATE TABLE IF NOT EXISTS creator_verifications (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  status text default 'pending',
  verification_type text,
  submitted_at timestamptz default now(),
  reviewed_at timestamptz,
  reviewer_id uuid references profiles(id) on delete set null,
  notes text
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  read boolean default false,
  created_at timestamptz default now(),
  data jsonb
);

-- Location data table
CREATE TABLE IF NOT EXISTS location_data (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  latitude numeric,
  longitude numeric,
  city text,
  state text,
  country text,
  created_at timestamptz default now()
);

-- User location preferences table
CREATE TABLE IF NOT EXISTS user_location_preferences (
  user_id uuid references profiles(id) on delete cascade primary key,
  share_location boolean default false,
  max_distance integer, -- in kilometers
  preferred_locations text[],
  updated_at timestamptz default now()
);

-- User blocks table
CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_id uuid references profiles(id) on delete cascade,
  blocked_id uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (blocker_id, blocked_id)
);

-- ========================================
-- 🎉 SCHEMA UPDATE COMPLETE!
-- ========================================
-- Your database now matches PROJECT_SCHEMA.md exactly!
-- 
-- Next steps:
-- 1. Run the RLS policies script (apply-rls-manual.sql)
-- 2. Test the security with: node scripts/test-rls-policies.js
-- ========================================
