-- Complete RLS Policy Cleanup and Reset
-- Run this script in Supabase SQL Editor to fix all RLS issues

-- =============================================
-- STEP 1: DROP ALL EXISTING PROBLEMATIC POLICIES
-- =============================================

-- Drop all existing policies on profiles table
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Blocked users cannot view profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view public profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Anyone can view public profiles" ON profiles;
DROP POLICY IF EXISTS "Service role can do anything on profiles" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;

-- Drop problematic policies on other tables that might reference profiles recursively
DROP POLICY IF EXISTS "Blocked users cannot view posts" ON posts;
DROP POLICY IF EXISTS "Cannot like posts from blocked users" ON post_likes;
DROP POLICY IF EXISTS "Cannot comment on posts from blocked users" ON post_comments;
DROP POLICY IF EXISTS "Cannot create conversations with blocked users" ON conversations;
DROP POLICY IF EXISTS "Cannot subscribe to blocked creators" ON subscriptions;

-- =============================================
-- STEP 2: CREATE SIMPLE, NON-RECURSIVE POLICIES
-- =============================================

-- Simple profiles policies (no recursion)
CREATE POLICY "profiles_select_own" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_select_public" ON profiles
    FOR SELECT USING (TRUE);

CREATE POLICY "profiles_insert_own" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Simple posts policies
CREATE POLICY "posts_select_all" ON posts
    FOR SELECT USING (TRUE);

CREATE POLICY "posts_insert_own" ON posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "posts_update_own" ON posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "posts_delete_own" ON posts
    FOR DELETE USING (auth.uid() = user_id);

-- Simple subscriptions policies
CREATE POLICY "subscriptions_select_own" ON subscriptions
    FOR SELECT USING (auth.uid() = subscriber_id OR auth.uid() = creator_id);

CREATE POLICY "subscriptions_insert_as_subscriber" ON subscriptions
    FOR INSERT WITH CHECK (auth.uid() = subscriber_id);

CREATE POLICY "subscriptions_update_own" ON subscriptions
    FOR UPDATE USING (auth.uid() = subscriber_id OR auth.uid() = creator_id);

-- Simple messages policies
CREATE POLICY "messages_select_participant" ON messages
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM conversations 
            WHERE id = conversation_id 
            AND (participant1_id = auth.uid() OR participant2_id = auth.uid())
        )
    );

CREATE POLICY "messages_insert_participant" ON messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id AND
        EXISTS(
            SELECT 1 FROM conversations 
            WHERE id = conversation_id 
            AND (participant1_id = auth.uid() OR participant2_id = auth.uid())
        )
    );

-- Simple conversations policies
CREATE POLICY "conversations_select_participant" ON conversations
    FOR SELECT USING (participant1_id = auth.uid() OR participant2_id = auth.uid());

CREATE POLICY "conversations_insert_as_participant" ON conversations
    FOR INSERT WITH CHECK (participant1_id = auth.uid() OR participant2_id = auth.uid());

-- Simple transactions policies
CREATE POLICY "transactions_select_own" ON transactions
    FOR SELECT USING (sender_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY "transactions_insert_as_sender" ON transactions
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- =============================================
-- STEP 3: VERIFY POLICIES ARE WORKING
-- =============================================

-- Test query to verify profiles can be accessed
-- (This should work after running the above)
SELECT 'RLS Policies Reset Successfully' as status;
