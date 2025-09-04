-- Create Test Data for Content Moderation System
-- Run this AFTER the main content_reports.sql script

-- First, let's check what users and posts exist in your database
-- Run these queries to see available data:

-- Check available users
SELECT id, username, display_name, is_admin 
FROM profiles 
ORDER BY created_at DESC 
LIMIT 10;

-- Check available posts
SELECT id, user_id, content_text, created_at 
FROM posts 
ORDER BY created_at DESC 
LIMIT 10;

-- If you have users and posts, you can create test reports like this:
-- (Replace the UUIDs with actual IDs from the queries above)

-- Example: Create a test report
-- INSERT INTO content_reports (
--     post_id,
--     reported_by,
--     report_reason,
--     report_description
-- ) VALUES (
--     'replace-with-actual-post-id',
--     'replace-with-actual-user-id',
--     'inappropriate_content',
--     'Test report for moderation system'
-- );

-- Test the moderation queue function
SELECT * FROM get_moderation_queue(10, 0);

-- Test the moderation queue view
SELECT * FROM moderation_queue_view LIMIT 5;

-- Check if any reports exist
SELECT COUNT(*) as total_reports FROM content_reports;

-- Check reports by status
SELECT status, COUNT(*) as count 
FROM content_reports 
GROUP BY status;
