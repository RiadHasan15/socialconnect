-- =============================================
-- SocialConnect-Tip: RLS Implementation Verification Script
-- This script verifies that ALL Row Level Security policies are properly implemented
-- Run this to ensure Phase 3.5.1 is complete
-- =============================================

-- 1. Check if RLS is enabled on all critical tables
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS_ENABLED"
FROM pg_tables 
WHERE schemaname = 'public' 
    AND tablename IN (
        'profiles', 'creator_verifications', 'follows', 'conversations', 
        'messages', 'posts', 'post_likes', 'post_comments', 'subscriptions', 
        'transactions', 'notifications', 'location_data', 'user_location_preferences', 
        'user_blocks'
    )
ORDER BY tablename;

-- 2. List all current RLS policies for security audit
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd as "OPERATION",
    qual as "CONDITION"
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 3. Check for tables that should have RLS but don't
SELECT 
    t.table_name,
    'MISSING RLS' as status
FROM information_schema.tables t
LEFT JOIN pg_tables pt ON t.table_name = pt.tablename AND pt.schemaname = 'public'
WHERE t.table_schema = 'public' 
    AND t.table_type = 'BASE TABLE'
    AND t.table_name NOT LIKE 'pg_%'
    AND t.table_name NOT LIKE 'information_%'
    AND (pt.rowsecurity IS NULL OR pt.rowsecurity = FALSE)
    AND t.table_name IN (
        'profiles', 'creator_verifications', 'follows', 'conversations', 
        'messages', 'posts', 'post_likes', 'post_comments', 'subscriptions', 
        'transactions', 'notifications', 'location_data', 'user_location_preferences', 
        'user_blocks'
    );

-- 4. Verify authentication function exists
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'auth' 
    AND routine_name = 'uid';

-- 5. Test basic RLS functionality (requires an authenticated user)
-- This will show if policies are working correctly
-- Note: Run these tests with different user contexts

-- Test 1: Check if profiles are accessible (should work for all)
EXPLAIN (ANALYZE, BUFFERS) 
SELECT id, username FROM profiles LIMIT 5;

-- Test 2: Check if messages respect RLS (should only show user's messages)
EXPLAIN (ANALYZE, BUFFERS) 
SELECT id, sender_id, content FROM messages LIMIT 5;

-- Test 3: Check if transactions respect RLS (should only show user's transactions)
EXPLAIN (ANALYZE, BUFFERS) 
SELECT id, sender_id, recipient_id, amount FROM transactions LIMIT 5;

-- 6. Critical Security Policy Verification
-- These queries check for the most important security policies

-- 6.1 Verify profiles have proper access control
SELECT count(*) as "PROFILE_POLICIES" 
FROM pg_policies 
WHERE tablename = 'profiles' 
    AND schemaname = 'public';

-- 6.2 Verify messages have conversation-based access control
SELECT count(*) as "MESSAGE_POLICIES" 
FROM pg_policies 
WHERE tablename = 'messages' 
    AND schemaname = 'public' 
    AND qual LIKE '%conversation%';

-- 6.3 Verify transactions have sender/recipient access control
SELECT count(*) as "TRANSACTION_POLICIES" 
FROM pg_policies 
WHERE tablename = 'transactions' 
    AND schemaname = 'public' 
    AND qual LIKE '%sender_id%recipient_id%';

-- 6.4 Verify subscriptions have subscriber/creator access control
SELECT count(*) as "SUBSCRIPTION_POLICIES" 
FROM pg_policies 
WHERE tablename = 'subscriptions' 
    AND schemaname = 'public' 
    AND qual LIKE '%subscriber_id%creator_id%';

-- 6.5 Verify admin-only access for creator verifications
SELECT count(*) as "ADMIN_POLICIES" 
FROM pg_policies 
WHERE tablename = 'creator_verifications' 
    AND schemaname = 'public' 
    AND qual LIKE '%is_admin%';

-- 7. Security Gaps Report
-- This section identifies potential security issues

-- 7.1 Tables without any policies (SECURITY RISK)
SELECT 
    pt.tablename,
    'NO_POLICIES' as security_risk
FROM pg_tables pt
LEFT JOIN pg_policies pp ON pt.tablename = pp.tablename AND pt.schemaname = pp.schemaname
WHERE pt.schemaname = 'public' 
    AND pt.rowsecurity = TRUE 
    AND pp.policyname IS NULL
    AND pt.tablename IN (
        'profiles', 'creator_verifications', 'follows', 'conversations', 
        'messages', 'posts', 'post_likes', 'post_comments', 'subscriptions', 
        'transactions', 'notifications', 'location_data', 'user_location_preferences', 
        'user_blocks'
    );

-- 7.2 Policies that might be too permissive
SELECT 
    tablename,
    policyname,
    cmd,
    'PERMISSIVE_POLICY' as warning
FROM pg_policies 
WHERE schemaname = 'public' 
    AND qual = 'true'  -- Policies that allow everything
    AND tablename IN ('transactions', 'messages', 'subscriptions');

-- 8. Performance Impact Analysis
-- Check if RLS policies might impact performance

SELECT 
    pt.tablename,
    COUNT(pp.policyname) as policy_count,
    CASE 
        WHEN COUNT(pp.policyname) > 5 THEN 'HIGH_POLICY_COUNT'
        WHEN COUNT(pp.policyname) = 0 THEN 'NO_POLICIES'
        ELSE 'NORMAL'
    END as performance_impact
FROM pg_tables pt
LEFT JOIN pg_policies pp ON pt.tablename = pp.tablename AND pt.schemaname = pp.schemaname
WHERE pt.schemaname = 'public' 
    AND pt.rowsecurity = TRUE
GROUP BY pt.tablename
ORDER BY policy_count DESC;

-- 9. Expected Results Summary
-- Based on our schema, we should have:
-- - profiles: 3 policies (view all, insert own, update own)
-- - creator_verifications: 4 policies (view own, insert own, admin view all, admin update)
-- - follows: 3 policies (view public, manage own, delete own)
-- - conversations: 2 policies (view own, create own)
-- - messages: 2 policies (view in own conversations, send in own conversations)
-- - posts: 4 policies (view public/premium with subscription, insert own, update own, delete own)
-- - post_likes: 3 policies (view all, like posts, unlike own)
-- - post_comments: 4 policies (view all, comment on posts, update own, delete own)
-- - subscriptions: 2 policies (view own, create own)
-- - transactions: 1 policy (view own)
-- - notifications: 2 policies (view own, update own)
-- - location_data: 1 policy (view all)
-- - user_location_preferences: 2 policies (view own, manage own)
-- - user_blocks: 2 policies (view own, manage own)

SELECT 
    'RLS_VERIFICATION_COMPLETE' as status,
    NOW() as verified_at,
    'Review the above results to ensure all policies are implemented correctly' as next_steps;
