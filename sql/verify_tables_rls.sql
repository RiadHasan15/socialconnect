-- Verify that all TABLES (not views) have RLS enabled
-- Views showing "Unrestricted" is normal - they inherit RLS from underlying tables

-- Check RLS status for all TABLES only
SELECT 
    schemaname,
    tablename,
    'TABLE' as table_type,
    rowsecurity as rls_enabled,
    CASE 
        WHEN rowsecurity = true THEN '✅ ENABLED - SECURE'
        ELSE '❌ DISABLED - NEEDS FIX'
    END as status
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY 
    CASE WHEN rowsecurity = false THEN 0 ELSE 1 END,
    tablename;

-- Count how many tables have RLS enabled vs disabled
SELECT 
    COUNT(*) as total_tables,
    COUNT(CASE WHEN rowsecurity = true THEN 1 END) as rls_enabled_count,
    COUNT(CASE WHEN rowsecurity = false THEN 1 END) as rls_disabled_count,
    CASE 
        WHEN COUNT(CASE WHEN rowsecurity = false THEN 1 END) = 0 THEN '🎉 ALL TABLES SECURE!'
        ELSE '⚠️ Some tables still need RLS enabled'
    END as overall_status
FROM pg_tables 
WHERE schemaname = 'public';

-- Show which tables (if any) still need RLS enabled
SELECT 
    'Tables that still need RLS:' as message,
    tablename
FROM pg_tables 
WHERE schemaname = 'public' 
AND rowsecurity = false
ORDER BY tablename;
