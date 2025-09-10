-- Check RLS Status for All Tables
-- This will show which tables still need RLS enabled

-- Check which tables have RLS enabled vs disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    CASE 
        WHEN rowsecurity = true THEN '✅ ENABLED'
        ELSE '❌ DISABLED - NEEDS FIX'
    END as status
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY 
    CASE WHEN rowsecurity = false THEN 0 ELSE 1 END,
    tablename;

-- Also check for any views that might be showing as "Unrestricted"
SELECT 
    schemaname,
    viewname as tablename,
    'VIEW' as table_type,
    'N/A' as rls_enabled,
    '⚠️ VIEW - Check manually' as status
FROM pg_views 
WHERE schemaname = 'public'
ORDER BY viewname;
