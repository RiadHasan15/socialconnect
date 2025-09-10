-- Safe RLS Policy Fix for SocialConnect-Tip
-- This script safely enables RLS and creates policies only for existing columns
-- Run this to fix the "Unrestricted" red badges in Supabase

-- =============================================
-- ENABLE RLS ON ALL TABLES (Safe Method)
-- =============================================

-- Enable RLS on all existing tables (this won't fail if table doesn't exist)
DO $$ 
BEGIN
    -- Enable RLS on tables that exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
        ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'posts') THEN
        ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'post_comments') THEN
        ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'comment_likes') THEN
        ALTER TABLE comment_likes ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'post_likes') THEN
        ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'follows') THEN
        ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversations') THEN
        ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') THEN
        ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'transactions') THEN
        ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
        ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'content_reports') THEN
        ALTER TABLE content_reports ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creator_settings') THEN
        ALTER TABLE creator_settings ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creator_payouts') THEN
        ALTER TABLE creator_payouts ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_fee_configs') THEN
        ALTER TABLE platform_fee_configs ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'auto_pricing_rules') THEN
        ALTER TABLE auto_pricing_rules ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'media_moderation') THEN
        ALTER TABLE media_moderation ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'page_views') THEN
        ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversion_events') THEN
        ALTER TABLE conversion_events ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'location_data') THEN
        ALTER TABLE location_data ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creator_verifications') THEN
        ALTER TABLE creator_verifications ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'moderation_actions') THEN
        ALTER TABLE moderation_actions ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps') THEN
        ALTER TABLE tipsnaps ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps_likes') THEN
        ALTER TABLE tipsnaps_likes ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps_comments') THEN
        ALTER TABLE tipsnaps_comments ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps_views') THEN
        ALTER TABLE tipsnaps_views ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- =============================================
-- DROP EXISTING POLICIES (Safe Method)
-- =============================================

-- Drop existing policies safely
DO $$ 
DECLARE
    policy_name TEXT;
    table_name TEXT;
BEGIN
    -- List of tables to process
    FOR table_name IN 
        SELECT unnest(ARRAY[
            'profiles', 'posts', 'post_comments', 'comment_likes', 'post_likes',
            'follows', 'conversations', 'messages', 'subscriptions', 'transactions',
            'notifications', 'content_reports', 'creator_settings', 'creator_payouts',
            'platform_fee_configs', 'auto_pricing_rules', 'media_moderation',
            'page_views', 'conversion_events', 'location_data', 'creator_verifications',
            'moderation_actions', 'tipsnaps', 'tipsnaps_likes', 'tipsnaps_comments', 'tipsnaps_views'
        ])
    LOOP
        -- Drop all existing policies for this table
        FOR policy_name IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE tablename = table_name AND schemaname = 'public'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON %I', policy_name, table_name);
        END LOOP;
    END LOOP;
END $$;

-- =============================================
-- CREATE BASIC RLS POLICIES (Safe Method)
-- =============================================

-- PROFILES TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
        -- Public profiles are viewable by everyone
        EXECUTE 'CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true)';
        
        -- Users can insert their own profile
        EXECUTE 'CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id)';
        
        -- Users can update their own profile
        EXECUTE 'CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id)';
    END IF;
END $$;

-- POSTS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'posts') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'user_id') THEN
            -- Public posts are viewable by everyone
            EXECUTE 'CREATE POLICY "Public posts are viewable by everyone" ON posts FOR SELECT USING (is_premium = FALSE OR auth.uid() IS NOT NULL)';
            
            -- Users can create posts
            EXECUTE 'CREATE POLICY "Users can create posts" ON posts FOR INSERT WITH CHECK (auth.uid() = user_id)';
            
            -- Users can update their own posts
            EXECUTE 'CREATE POLICY "Users can update their own posts" ON posts FOR UPDATE USING (auth.uid() = user_id)';
            
            -- Users can delete their own posts
            EXECUTE 'CREATE POLICY "Users can delete their own posts" ON posts FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- POST COMMENTS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'post_comments') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'post_comments' AND column_name = 'user_id') THEN
            -- Public comments are viewable by everyone
            EXECUTE 'CREATE POLICY "Public comments are viewable by everyone" ON post_comments FOR SELECT USING (true)';
            
            -- Users can create comments
            EXECUTE 'CREATE POLICY "Users can create comments" ON post_comments FOR INSERT WITH CHECK (auth.uid() = user_id)';
            
            -- Users can update their own comments
            EXECUTE 'CREATE POLICY "Users can update their own comments" ON post_comments FOR UPDATE USING (auth.uid() = user_id)';
            
            -- Users can delete their own comments
            EXECUTE 'CREATE POLICY "Users can delete their own comments" ON post_comments FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- COMMENT LIKES TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'comment_likes') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'comment_likes' AND column_name = 'user_id') THEN
            -- Users can view comment likes
            EXECUTE 'CREATE POLICY "Users can view comment likes" ON comment_likes FOR SELECT USING (true)';
            
            -- Users can like comments
            EXECUTE 'CREATE POLICY "Users can like comments" ON comment_likes FOR INSERT WITH CHECK (auth.uid() = user_id)';
            
            -- Users can unlike comments
            EXECUTE 'CREATE POLICY "Users can unlike comments" ON comment_likes FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- POST LIKES TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'post_likes') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'post_likes' AND column_name = 'user_id') THEN
            -- Users can view post likes
            EXECUTE 'CREATE POLICY "Users can view post likes" ON post_likes FOR SELECT USING (true)';
            
            -- Users can like posts
            EXECUTE 'CREATE POLICY "Users can like posts" ON post_likes FOR INSERT WITH CHECK (auth.uid() = user_id)';
            
            -- Users can unlike posts
            EXECUTE 'CREATE POLICY "Users can unlike posts" ON post_likes FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- FOLLOWS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'follows') THEN
        -- Check if follower_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'follows' AND column_name = 'follower_id') THEN
            -- Users can view follows
            EXECUTE 'CREATE POLICY "Users can view follows" ON follows FOR SELECT USING (true)';
            
            -- Users can create follows
            EXECUTE 'CREATE POLICY "Users can create follows" ON follows FOR INSERT WITH CHECK (auth.uid() = follower_id)';
            
            -- Users can delete their own follows
            EXECUTE 'CREATE POLICY "Users can delete their own follows" ON follows FOR DELETE USING (auth.uid() = follower_id)';
        END IF;
    END IF;
END $$;

-- CONVERSATIONS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversations') THEN
        -- Check if participant columns exist
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'conversations' AND column_name = 'participant1_id') THEN
            -- Users can view their own conversations
            EXECUTE 'CREATE POLICY "Users can view their own conversations" ON conversations FOR SELECT USING (auth.uid() = participant1_id OR auth.uid() = participant2_id)';
            
            -- Users can create conversations
            EXECUTE 'CREATE POLICY "Users can create conversations" ON conversations FOR INSERT WITH CHECK (auth.uid() = participant1_id OR auth.uid() = participant2_id)';
        END IF;
    END IF;
END $$;

-- MESSAGES TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        -- Check if sender_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sender_id') THEN
            -- Users can view messages in their conversations
            EXECUTE 'CREATE POLICY "Users can view messages in their conversations" ON messages FOR SELECT USING (
                EXISTS(
                    SELECT 1 FROM conversations 
                    WHERE id = conversation_id 
                    AND (participant1_id = auth.uid() OR participant2_id = auth.uid())
                )
            )';
            
            -- Users can send messages in their conversations
            EXECUTE 'CREATE POLICY "Users can send messages in their conversations" ON messages FOR INSERT WITH CHECK (
                auth.uid() = sender_id AND
                EXISTS(
                    SELECT 1 FROM conversations 
                    WHERE id = conversation_id 
                    AND (participant1_id = auth.uid() OR participant2_id = auth.uid())
                )
            )';
        END IF;
    END IF;
END $$;

-- SUBSCRIPTIONS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') THEN
        -- Check if subscriber_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'subscriber_id') THEN
            -- Users can view their subscriptions
            EXECUTE 'CREATE POLICY "Users can view their subscriptions" ON subscriptions FOR SELECT USING (auth.uid() = subscriber_id OR auth.uid() = creator_id)';
            
            -- Users can create subscriptions
            EXECUTE 'CREATE POLICY "Users can create subscriptions" ON subscriptions FOR INSERT WITH CHECK (auth.uid() = subscriber_id)';
            
            -- Users can update their subscriptions
            EXECUTE 'CREATE POLICY "Users can update their subscriptions" ON subscriptions FOR UPDATE USING (auth.uid() = subscriber_id)';
        END IF;
    END IF;
END $$;

-- TRANSACTIONS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'transactions') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'transactions' AND column_name = 'user_id') THEN
            -- Users can view their transactions
            EXECUTE 'CREATE POLICY "Users can view their transactions" ON transactions FOR SELECT USING (auth.uid() = user_id OR auth.uid() = recipient_id)';
            
            -- Users can create transactions
            EXECUTE 'CREATE POLICY "Users can create transactions" ON transactions FOR INSERT WITH CHECK (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- NOTIFICATIONS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
            -- Users can view their notifications
            EXECUTE 'CREATE POLICY "Users can view their notifications" ON notifications FOR SELECT USING (auth.uid() = user_id)';
            
            -- System can create notifications
            EXECUTE 'CREATE POLICY "System can create notifications" ON notifications FOR INSERT WITH CHECK (true)';
            
            -- Users can update their notifications
            EXECUTE 'CREATE POLICY "Users can update their notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- TIPSNAPS TABLE (if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tipsnaps' AND column_name = 'user_id') THEN
            -- Public tipsnaps are viewable by everyone (unless private)
            EXECUTE 'CREATE POLICY "Public tipsnaps are viewable by everyone" ON tipsnaps FOR SELECT USING (
                is_private = FALSE OR 
                (auth.uid() IS NOT NULL AND auth.uid() = user_id)
            )';
            
            -- Only Pro/Elite users can create TipSnaps
            EXECUTE 'CREATE POLICY "Pro/Elite users can create tipsnaps" ON tipsnaps FOR INSERT WITH CHECK (
                auth.uid() = user_id AND
                EXISTS(
                    SELECT 1 FROM profiles 
                    WHERE id = auth.uid() 
                    AND plan IN (''pro'', ''elite'', ''creator'')
                )
            )';
            
            -- Users can update their own TipSnaps
            EXECUTE 'CREATE POLICY "Users can update their own tipsnaps" ON tipsnaps FOR UPDATE USING (auth.uid() = user_id)';
            
            -- Users can delete their own TipSnaps
            EXECUTE 'CREATE POLICY "Users can delete their own tipsnaps" ON tipsnaps FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- TIPSNAPS LIKES TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps_likes') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tipsnaps_likes' AND column_name = 'user_id') THEN
            -- Users can view tipsnap likes
            EXECUTE 'CREATE POLICY "Users can view tipsnap likes" ON tipsnaps_likes FOR SELECT USING (true)';
            
            -- Users can like tipsnaps
            EXECUTE 'CREATE POLICY "Users can like tipsnaps" ON tipsnaps_likes FOR INSERT WITH CHECK (auth.uid() = user_id)';
            
            -- Users can unlike tipsnaps
            EXECUTE 'CREATE POLICY "Users can unlike tipsnaps" ON tipsnaps_likes FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- TIPSNAPS COMMENTS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps_comments') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tipsnaps_comments' AND column_name = 'user_id') THEN
            -- Users can view tipsnap comments
            EXECUTE 'CREATE POLICY "Users can view tipsnap comments" ON tipsnaps_comments FOR SELECT USING (true)';
            
            -- Users can create tipsnap comments
            EXECUTE 'CREATE POLICY "Users can create tipsnap comments" ON tipsnaps_comments FOR INSERT WITH CHECK (auth.uid() = user_id)';
            
            -- Users can update their own tipsnap comments
            EXECUTE 'CREATE POLICY "Users can update their own tipsnap comments" ON tipsnaps_comments FOR UPDATE USING (auth.uid() = user_id)';
            
            -- Users can delete their own tipsnap comments
            EXECUTE 'CREATE POLICY "Users can delete their own tipsnap comments" ON tipsnaps_comments FOR DELETE USING (auth.uid() = user_id)';
        END IF;
    END IF;
END $$;

-- TIPSNAPS VIEWS TABLE
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tipsnaps_views') THEN
        -- Check if user_id column exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tipsnaps_views' AND column_name = 'user_id') THEN
            -- Users can view tipsnap analytics
            EXECUTE 'CREATE POLICY "Users can view tipsnap analytics" ON tipsnaps_views FOR SELECT USING (
                auth.uid() = (
                    SELECT user_id FROM tipsnaps WHERE id = tipsnap_id
                )
            )';
            
            -- Anyone can record tipsnap views
            EXECUTE 'CREATE POLICY "Anyone can record tipsnap views" ON tipsnaps_views FOR INSERT WITH CHECK (true)';
        END IF;
    END IF;
END $$;

-- =============================================
-- VERIFY RLS IS ENABLED
-- =============================================

-- Check which tables have RLS enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;

-- Check which policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
