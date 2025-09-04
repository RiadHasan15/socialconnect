-- Test Notification Delete Functionality
-- Run this in your Supabase SQL Editor to test if notifications can be deleted

-- First, let's check if we have any notifications
SELECT id, user_id, type, title, content, created_at 
FROM notifications 
ORDER BY created_at DESC 
LIMIT 5;

-- Test deleting a notification (replace 'NOTIFICATION_ID_HERE' with actual ID)
-- Uncomment and run this with a real notification ID:
/*
DELETE FROM notifications 
WHERE id = 'NOTIFICATION_ID_HERE';
*/

-- Check if the notification was deleted
-- SELECT * FROM notifications WHERE id = 'NOTIFICATION_ID_HERE';

-- Check RLS policies on notifications table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'notifications';

-- Instructions:
-- 1. Run the first query to see your notifications
-- 2. Copy a notification ID from the results
-- 3. Replace 'NOTIFICATION_ID_HERE' with the actual ID
-- 4. Uncomment and run the DELETE query
-- 5. Check if it was deleted with the SELECT query
