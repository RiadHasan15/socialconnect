-- Test Data for Content Moderation System
-- This script creates sample content reports for testing
-- Run this AFTER creating the content_reports table

-- First, let's create some test posts (if they don't exist)
-- Note: You'll need to replace these UUIDs with actual user IDs from your profiles table

-- Insert test content reports
-- Replace the UUIDs below with actual user and post IDs from your database

INSERT INTO content_reports (
    post_id,
    reported_by,
    report_reason,
    report_description,
    status
) VALUES 
-- Example reports (replace with actual IDs)
-- (
--     'your-post-id-1',  -- Replace with actual post ID
--     'your-user-id-1',  -- Replace with actual user ID who reported
--     'inappropriate_content',
--     'This post contains inappropriate language and content',
--     'pending'
-- ),
-- (
--     'your-post-id-2',  -- Replace with actual post ID
--     'your-user-id-2',  -- Replace with actual user ID who reported
--     'spam',
--     'This appears to be spam content',
--     'pending'
-- ),
-- (
--     'your-post-id-3',  -- Replace with actual post ID
--     'your-user-id-3',  -- Replace with actual user ID who reported
--     'harassment',
--     'This post is harassing another user',
--     'under_review'
-- )
;

-- To get actual user and post IDs, run these queries first:
-- SELECT id, username, display_name FROM profiles LIMIT 5;
-- SELECT id, user_id, content_text FROM posts LIMIT 5;

-- Then use those IDs in the INSERT statements above

-- Example of how to create a report programmatically:
-- INSERT INTO content_reports (
--     post_id,
--     reported_by,
--     report_reason,
--     report_description
-- ) VALUES (
--     'actual-post-id-here',
--     'actual-user-id-here',
--     'inappropriate_content',
--     'User reported this content as inappropriate'
-- );

-- To test the moderation queue function:
-- SELECT * FROM get_moderation_queue(10, 0);

-- To test resolving a report:
-- SELECT resolve_content_report(
--     'report-id-here',
--     'admin-user-id-here',
--     'content_approved',
--     'Content reviewed and approved'
-- );
