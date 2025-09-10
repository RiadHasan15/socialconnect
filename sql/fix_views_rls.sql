-- Fix RLS for Database Views
-- Views need special handling - they inherit RLS from underlying tables

-- =============================================
-- ENABLE RLS ON ALL VIEWS
-- =============================================

-- Enable RLS on all views (this makes them respect RLS from underlying tables)
DO $$ 
BEGIN
    -- Enable RLS on each view
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'admin_pending_disputes') THEN
        ALTER VIEW admin_pending_disputes ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'admin_pending_refunds') THEN
        ALTER VIEW admin_pending_refunds ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'comment_stats') THEN
        ALTER VIEW comment_stats ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'current_platform_fee') THEN
        ALTER VIEW current_platform_fee ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'post_analytics_summary') THEN
        ALTER VIEW post_analytics_summary ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'post_comments_with_replies') THEN
        ALTER VIEW post_comments_with_replies ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'profile_view_summary') THEN
        ALTER VIEW profile_view_summary ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'safety_net_reviews') THEN
        ALTER VIEW safety_net_reviews ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- =============================================
-- CREATE RLS POLICIES FOR VIEWS
-- =============================================

-- Admin Pending Disputes View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'admin_pending_disputes') THEN
        -- Only admins can view pending disputes
        EXECUTE 'CREATE POLICY "Admins can view pending disputes" ON admin_pending_disputes FOR SELECT USING (
            EXISTS(
                SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND is_admin = true
            )
        )';
    END IF;
END $$;

-- Admin Pending Refunds View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'admin_pending_refunds') THEN
        -- Only admins can view pending refunds
        EXECUTE 'CREATE POLICY "Admins can view pending refunds" ON admin_pending_refunds FOR SELECT USING (
            EXISTS(
                SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND is_admin = true
            )
        )';
    END IF;
END $$;

-- Comment Stats View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'comment_stats') THEN
        -- Public can view comment stats
        EXECUTE 'CREATE POLICY "Public can view comment stats" ON comment_stats FOR SELECT USING (true)';
    END IF;
END $$;

-- Current Platform Fee View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'current_platform_fee') THEN
        -- Public can view current platform fee
        EXECUTE 'CREATE POLICY "Public can view platform fee" ON current_platform_fee FOR SELECT USING (true)';
    END IF;
END $$;

-- Post Analytics Summary View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'post_analytics_summary') THEN
        -- Only post owners and admins can view analytics
        EXECUTE 'CREATE POLICY "Post owners and admins can view analytics" ON post_analytics_summary FOR SELECT USING (
            auth.uid() = user_id OR
            EXISTS(
                SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND is_admin = true
            )
        )';
    END IF;
END $$;

-- Post Comments With Replies View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'post_comments_with_replies') THEN
        -- Public can view comments with replies
        EXECUTE 'CREATE POLICY "Public can view comments with replies" ON post_comments_with_replies FOR SELECT USING (true)';
    END IF;
END $$;

-- Profile View Summary View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'profile_view_summary') THEN
        -- Only profile owners and admins can view view summary
        EXECUTE 'CREATE POLICY "Profile owners and admins can view summary" ON profile_view_summary FOR SELECT USING (
            auth.uid() = user_id OR
            EXISTS(
                SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND is_admin = true
            )
        )';
    END IF;
END $$;

-- Safety Net Reviews View
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'safety_net_reviews') THEN
        -- Only admins can view safety net reviews
        EXECUTE 'CREATE POLICY "Admins can view safety net reviews" ON safety_net_reviews FOR SELECT USING (
            EXISTS(
                SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND is_admin = true
            )
        )';
    END IF;
END $$;

-- =============================================
-- VERIFY VIEWS RLS STATUS
-- =============================================

-- Check RLS status for all views
SELECT 
    schemaname,
    viewname as tablename,
    'VIEW' as table_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_class c 
            JOIN pg_namespace n ON n.oid = c.relnamespace 
            WHERE c.relname = viewname 
            AND n.nspname = schemaname 
            AND c.relrowsecurity = true
        ) THEN '✅ ENABLED'
        ELSE '❌ DISABLED'
    END as rls_status
FROM pg_views 
WHERE schemaname = 'public'
ORDER BY viewname;

-- Check policies created for views
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public'
AND tablename IN (
    'admin_pending_disputes', 'admin_pending_refunds', 'comment_stats',
    'current_platform_fee', 'post_analytics_summary', 'post_comments_with_replies',
    'profile_view_summary', 'safety_net_reviews'
)
ORDER BY tablename, policyname;
