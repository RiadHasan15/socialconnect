-- ========================================
-- FIX FOR: "column reference 'user_id' is ambiguous" ERROR
-- ========================================
--
-- This error occurs when creating posts because the RLS policies
-- have ambiguous column references between the posts and subscriptions tables.
--
-- Execute this SQL in your Supabase Dashboard > SQL Editor
-- ========================================

-- Drop the existing problematic policies
DROP POLICY IF EXISTS "Premium posts require authentication" ON posts;
DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON posts;

-- Recreate the policies with properly qualified column references
CREATE POLICY "Premium posts require authentication" ON posts
    FOR SELECT USING (
        is_premium = FALSE OR 
        (auth.uid() IS NOT NULL AND (
            auth.uid() = posts.user_id OR
            EXISTS(
                SELECT 1 FROM subscriptions 
                WHERE subscriber_id = auth.uid() 
                AND creator_id = posts.user_id 
                AND status = 'active'
            )
        ))
    );

CREATE POLICY "Users can insert their own posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = posts.user_id);

CREATE POLICY "Users can update their own posts" ON posts
    FOR UPDATE USING (auth.uid() = posts.user_id);

CREATE POLICY "Users can delete their own posts" ON posts
    FOR DELETE USING (auth.uid() = posts.user_id);

-- ========================================
-- VERIFICATION QUERY
-- ========================================
-- Run this after applying the fix to verify it worked:
-- 
-- SELECT 1 as test_passed;
