-- Test Notification System
-- This script tests if the notification system is working correctly
-- Run this in your Supabase SQL Editor

-- First, let's check if the notifications table exists and has the right structure
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'notifications'
ORDER BY ordinal_position;

-- Check if we have any profiles to test with
SELECT id, username, display_name 
FROM profiles 
LIMIT 3;

-- Test 1: Insert a test notification
-- Replace 'YOUR_USER_ID_HERE' with an actual user ID from the profiles table
/*
INSERT INTO notifications (user_id, type, title, content, data)
VALUES (
    'YOUR_USER_ID_HERE', -- Replace with actual user ID
    'comment',
    '💬 New Comment',
    'Test user commented on your post',
    '{"postId": "test-post-123", "commentId": "test-comment-456"}'::jsonb
);
*/

-- Test 2: Check if the notification was inserted
-- SELECT * FROM notifications ORDER BY created_at DESC LIMIT 5;

-- Test 3: Test the unread count function
-- SELECT get_unread_notification_count('YOUR_USER_ID_HERE'); -- Replace with actual user ID

-- Test 4: Test marking notification as read
-- UPDATE notifications 
-- SET read_at = NOW() 
-- WHERE user_id = 'YOUR_USER_ID_HERE' AND read_at IS NULL;

-- Test 5: Check RLS policies are working
-- This should only return notifications for the authenticated user
-- SELECT * FROM notifications WHERE user_id = auth.uid();

-- Instructions for manual testing:
-- 1. Replace 'YOUR_USER_ID_HERE' with an actual user ID from your profiles table
-- 2. Uncomment the test queries above
-- 3. Run them one by one to test the notification system
-- 4. Check the notification panel in your app to see if notifications appear
