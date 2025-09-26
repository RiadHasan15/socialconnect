-- Diagnose content_reports table structure
-- Run this to see what columns actually exist

-- Check if content_reports table exists and what columns it has
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'content_reports' 
ORDER BY ordinal_position;

-- If the table exists but has wrong columns, we'll see them here
-- If no results, the table doesn't exist at all

-- Also check what tables DO exist with 'report' in the name
SELECT table_name 
FROM information_schema.tables 
WHERE table_name LIKE '%report%' 
   OR table_name LIKE '%content%';

-- Check for any existing functions
SELECT routine_name, routine_type
FROM information_schema.routines 
WHERE routine_name LIKE '%report%' 
   OR routine_name LIKE '%moderation%';