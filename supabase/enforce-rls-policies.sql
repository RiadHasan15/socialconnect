-- =============================================
-- SocialConnect-Tip: Critical RLS Policy Enforcement
-- This script ensures ALL critical RLS policies are properly implemented
-- Run this to complete Phase 3.5.1
-- =============================================

-- STEP 1: Enable RLS on ALL critical tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_location_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;

-- STEP 2: Drop existing policies (for clean slate)
-- Profiles policies
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;

-- Creator verifications policies
DROP POLICY IF EXISTS "Users can view their own verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Users can insert their own verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Admins can view all verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Admins can update verifications" ON creator_verifications;

-- Follows policies
DROP POLICY IF EXISTS "Users can view public follows" ON follows;
DROP POLICY IF EXISTS "Users can manage their own follows" ON follows;
DROP POLICY IF EXISTS "Users can delete their own follows" ON follows;

-- Conversations policies
DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;

-- Messages policies
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages in their conversations" ON messages;

-- Posts policies
DROP POLICY IF EXISTS "Public posts are viewable by everyone" ON posts;
DROP POLICY IF EXISTS "Premium posts require authentication" ON posts;
DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON posts;

-- Post likes policies
DROP POLICY IF EXISTS "Post likes are viewable by everyone" ON post_likes;
DROP POLICY IF EXISTS "Users can like posts" ON post_likes;
DROP POLICY IF EXISTS "Users can unlike their own likes" ON post_likes;

-- Post comments policies
DROP POLICY IF EXISTS "Comments are viewable by everyone" ON post_comments;
DROP POLICY IF EXISTS "Users can comment on posts" ON post_comments;
DROP POLICY IF EXISTS "Users can update their own comments" ON post_comments;
DROP POLICY IF EXISTS "Users can delete their own comments" ON post_comments;

-- Subscriptions policies
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON subscriptions;
DROP POLICY IF EXISTS "Users can create subscriptions" ON subscriptions;

-- Transactions policies
DROP POLICY IF EXISTS "Users can view their own transactions" ON transactions;

-- Notifications policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;

-- Location data policies
DROP POLICY IF EXISTS "Location data is viewable by everyone" ON location_data;

-- User location preferences policies
DROP POLICY IF EXISTS "Users can view their own location preferences" ON user_location_preferences;
DROP POLICY IF EXISTS "Users can manage their own location preferences" ON user_location_preferences;

-- User blocks policies
DROP POLICY IF EXISTS "Users can view their own blocks" ON user_blocks;
DROP POLICY IF EXISTS "Users can manage their own blocks" ON user_blocks;

-- STEP 3: Create CRITICAL SECURITY POLICIES

-- =============================================
-- PROFILES TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Public profiles are viewable by everyone" ON profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- =============================================
-- CREATOR VERIFICATIONS POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own verifications" ON creator_verifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own verifications" ON creator_verifications
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all verifications" ON creator_verifications
    FOR SELECT USING (EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE));

CREATE POLICY "Admins can update verifications" ON creator_verifications
    FOR UPDATE USING (EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE));

-- =============================================
-- FOLLOWS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view public follows" ON follows
    FOR SELECT USING (true);

CREATE POLICY "Users can manage their own follows" ON follows
    FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can delete their own follows" ON follows
    FOR DELETE USING (auth.uid() = follower_id);

-- =============================================
-- CONVERSATIONS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own conversations" ON conversations
    FOR SELECT USING (auth.uid() = participant1_id OR auth.uid() = participant2_id);

CREATE POLICY "Users can create conversations" ON conversations
    FOR INSERT WITH CHECK (auth.uid() = participant1_id OR auth.uid() = participant2_id);

-- =============================================
-- MESSAGES TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view messages in their conversations" ON messages
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM conversations 
            WHERE id = conversation_id 
            AND (participant1_id = auth.uid() OR participant2_id = auth.uid())
        )
    );

CREATE POLICY "Users can send messages in their conversations" ON messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id AND
        EXISTS(
            SELECT 1 FROM conversations 
            WHERE id = conversation_id 
            AND (participant1_id = auth.uid() OR participant2_id = auth.uid())
        )
    );

-- =============================================
-- POSTS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Public posts are viewable by everyone" ON posts
    FOR SELECT USING (is_premium = FALSE OR auth.uid() IS NOT NULL);

CREATE POLICY "Premium posts require subscription or ownership" ON posts
    FOR SELECT USING (
        is_premium = FALSE OR 
        auth.uid() = user_id OR
        EXISTS(
            SELECT 1 FROM subscriptions 
            WHERE subscriber_id = auth.uid() 
            AND creator_id = posts.user_id 
            AND status = 'active'
        )
    );

CREATE POLICY "Users can insert their own posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own posts" ON posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts" ON posts
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- POST LIKES TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Post likes are viewable by everyone" ON post_likes
    FOR SELECT USING (true);

CREATE POLICY "Users can like posts" ON post_likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike their own likes" ON post_likes
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- POST COMMENTS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Comments are viewable by everyone" ON post_comments
    FOR SELECT USING (true);

CREATE POLICY "Users can comment on posts" ON post_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments" ON post_comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments" ON post_comments
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- SUBSCRIPTIONS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own subscriptions" ON subscriptions
    FOR SELECT USING (auth.uid() = subscriber_id OR auth.uid() = creator_id);

CREATE POLICY "Users can create subscriptions" ON subscriptions
    FOR INSERT WITH CHECK (auth.uid() = subscriber_id);

-- =============================================
-- TRANSACTIONS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own transactions" ON transactions
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- =============================================
-- NOTIFICATIONS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- =============================================
-- LOCATION DATA TABLE POLICIES (PUBLIC)
-- =============================================
CREATE POLICY "Location data is viewable by everyone" ON location_data
    FOR SELECT USING (true);

-- =============================================
-- USER LOCATION PREFERENCES POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own location preferences" ON user_location_preferences
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own location preferences" ON user_location_preferences
    FOR ALL USING (auth.uid() = user_id);

-- =============================================
-- USER BLOCKS TABLE POLICIES (CRITICAL)
-- =============================================
CREATE POLICY "Users can view their own blocks" ON user_blocks
    FOR SELECT USING (auth.uid() = blocker_id);

CREATE POLICY "Users can manage their own blocks" ON user_blocks
    FOR ALL USING (auth.uid() = blocker_id);

-- =============================================
-- VERIFICATION: List all enabled RLS tables
-- =============================================
SELECT 
    tablename,
    rowsecurity as "RLS_ENABLED",
    COUNT(pol.policyname) as "POLICY_COUNT"
FROM pg_tables tbl
LEFT JOIN pg_policies pol ON tbl.tablename = pol.tablename AND tbl.schemaname = pol.schemaname
WHERE tbl.schemaname = 'public' 
    AND tbl.tablename IN (
        'profiles', 'creator_verifications', 'follows', 'conversations', 
        'messages', 'posts', 'post_likes', 'post_comments', 'subscriptions', 
        'transactions', 'notifications', 'location_data', 'user_location_preferences', 
        'user_blocks'
    )
GROUP BY tablename, rowsecurity
ORDER BY tablename;

-- =============================================
-- SUCCESS MESSAGE
-- =============================================
SELECT 
    'PHASE_3_5_1_COMPLETE' as status,
    'All critical RLS policies have been implemented' as message,
    NOW() as completed_at;
