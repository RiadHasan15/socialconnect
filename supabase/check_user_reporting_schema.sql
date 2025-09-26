-- User Reporting Schema Setup Check & Fix
-- Run this to ensure all required tables, functions, and views exist

-- Check if tables exist
DO $$
BEGIN
    -- Check content_reports table
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'content_reports') THEN
        RAISE NOTICE 'ERROR: content_reports table is missing!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_tables_fixed.sql';
    ELSE
        RAISE NOTICE '✅ content_reports table exists';
    END IF;
    
    -- Check admin_messages table
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'admin_messages') THEN
        RAISE NOTICE 'ERROR: admin_messages table is missing!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_tables_fixed.sql';
    ELSE
        RAISE NOTICE '✅ admin_messages table exists';
    END IF;
    
    -- Check report_actions table
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'report_actions') THEN
        RAISE NOTICE 'ERROR: report_actions table is missing!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_tables_fixed.sql';
    ELSE
        RAISE NOTICE '✅ report_actions table exists';
    END IF;
    
    -- Check report_statistics table
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'report_statistics') THEN
        RAISE NOTICE 'ERROR: report_statistics table is missing!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_tables_fixed.sql';
    ELSE
        RAISE NOTICE '✅ report_statistics table exists';
    END IF;
END
$$;

-- Check if functions exist
DO $$
BEGIN
    -- Check resolve_content_report function
    IF NOT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_name = 'resolve_content_report'
        AND routine_type = 'FUNCTION'
    ) THEN
        RAISE NOTICE 'ERROR: resolve_content_report function is missing!';
        RAISE NOTICE 'Please run: supabase/resolve_content_report_function.sql';
    ELSE
        RAISE NOTICE '✅ resolve_content_report function exists';
    END IF;
    
    -- Check create_content_report function
    IF NOT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_name = 'create_content_report'
        AND routine_type = 'FUNCTION'
    ) THEN
        RAISE NOTICE 'ERROR: create_content_report function is missing!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_functions.sql';
    ELSE
        RAISE NOTICE '✅ create_content_report function exists';
    END IF;
    
    -- Check get_moderation_queue function
    IF NOT EXISTS (
        SELECT FROM information_schema.routines 
        WHERE routine_name = 'get_moderation_queue'
        AND routine_type = 'FUNCTION'
    ) THEN
        RAISE NOTICE 'ERROR: get_moderation_queue function is missing!';
        RAISE NOTICE 'Please run: supabase/content_reports_bridge_view.sql';
    ELSE
        RAISE NOTICE '✅ get_moderation_queue function exists';
    END IF;
END
$$;

-- Check if views exist
DO $$
BEGIN
    -- Check bridge view
    IF NOT EXISTS (
        SELECT FROM information_schema.views 
        WHERE table_name = 'v_content_reports_bridge'
    ) THEN
        RAISE NOTICE 'ERROR: v_content_reports_bridge view is missing!';
        RAISE NOTICE 'Please run: supabase/content_reports_bridge_view.sql';
    ELSE
        RAISE NOTICE '✅ v_content_reports_bridge view exists';
    END IF;
END
$$;

-- Check RLS policies
DO $$
DECLARE
    policy_count INTEGER;
BEGIN
    -- Check content_reports RLS policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies 
    WHERE tablename = 'content_reports';
    
    IF policy_count = 0 THEN
        RAISE NOTICE 'ERROR: No RLS policies found for content_reports!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_functions.sql';
    ELSE
        RAISE NOTICE '✅ content_reports has % RLS policies', policy_count;
    END IF;
    
    -- Check admin_messages RLS policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies 
    WHERE tablename = 'admin_messages';
    
    IF policy_count = 0 THEN
        RAISE NOTICE 'ERROR: No RLS policies found for admin_messages!';
        RAISE NOTICE 'Please run: supabase/2025-09-26_user_reporting_functions.sql';
    ELSE
        RAISE NOTICE '✅ admin_messages has % RLS policies', policy_count;
    END IF;
END
$$;

-- Final summary
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== USER REPORTING SCHEMA STATUS ===';
    RAISE NOTICE 'If you see any ERROR messages above, please run the suggested SQL files.';
    RAISE NOTICE '';
    RAISE NOTICE 'Required files to run in order:';
    RAISE NOTICE '1. supabase/2025-09-26_user_reporting_tables_fixed.sql (creates tables)';
    RAISE NOTICE '2. supabase/2025-09-26_user_reporting_functions.sql (creates functions & RLS)';
    RAISE NOTICE '3. supabase/resolve_content_report_function.sql (creates missing resolve function)';
    RAISE NOTICE '4. supabase/content_reports_bridge_view.sql (creates interface bridge)';
    RAISE NOTICE '';
    RAISE NOTICE 'After running all files, the Phase 3.6 User Reporting System should work correctly.';
END
$$;