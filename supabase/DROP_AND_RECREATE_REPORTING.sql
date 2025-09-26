-- DESTRUCTIVE: Drop and recreate content_reports and related tables
-- ⚠️  WARNING: This will delete ALL existing reporting data! ⚠️
-- Only run this if you're okay with losing existing reports

-- Step 1: Drop dependent tables first (foreign key constraints)
DROP TABLE IF EXISTS report_actions CASCADE;
DROP TABLE IF EXISTS admin_messages CASCADE;

-- Step 2: Drop the main table
DROP TABLE IF EXISTS content_reports CASCADE;

-- Step 3: Drop related tables if they exist
DROP TABLE IF EXISTS user_safety_settings CASCADE;
DROP TABLE IF EXISTS safety_incidents CASCADE; 
DROP TABLE IF EXISTS report_statistics CASCADE;

-- Step 4: Drop any views that depend on these tables
DROP VIEW IF EXISTS v_content_reports_bridge CASCADE;

-- Step 5: Drop any functions that depend on these tables
DROP FUNCTION IF EXISTS get_moderation_queue(INTEGER, INTEGER) CASCADE;
DROP FUNCTION IF EXISTS resolve_content_report(UUID, UUID, VARCHAR(50), TEXT) CASCADE;
DROP FUNCTION IF EXISTS create_content_report(VARCHAR(50), UUID, VARCHAR(100), TEXT, TEXT) CASCADE;

-- Step 6: Now recreate everything fresh
-- Run the complete setup script after this

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🗑️  All reporting tables and functions have been dropped';
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  NEXT STEP: Run SETUP_USER_REPORTING_COMPLETE.sql to recreate everything';
    RAISE NOTICE '';
END $$;