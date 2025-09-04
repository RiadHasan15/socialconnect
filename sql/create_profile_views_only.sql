-- Profile Views Tracking System
-- Created: January 3, 2025
-- Description: Adds profile view tracking (photo views already exist)

-- =============================================
-- PROFILE VIEWS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS profile_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    viewer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous views
    ip_address INET, -- Track anonymous views by IP
    user_agent TEXT, -- Browser/device info
    viewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    
    -- Note: Duplicate prevention will be handled by the application logic
    -- since we can't use DATE() function in UNIQUE constraints
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================
CREATE INDEX IF NOT EXISTS idx_profile_views_profile_user_id ON profile_views(profile_user_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_viewer_user_id ON profile_views(viewer_user_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_viewed_at ON profile_views(viewed_at DESC);
-- Note: DATE() function cannot be used in indexes directly
-- We'll use the viewed_at timestamp index for date-based queries

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE profile_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view profile view counts" ON profile_views
    FOR SELECT USING (true);

CREATE POLICY "Anyone can create profile views" ON profile_views
    FOR INSERT WITH CHECK (true);

-- =============================================
-- FUNCTIONS FOR TRACKING
-- =============================================

-- Function to track profile view
CREATE OR REPLACE FUNCTION track_profile_view(
    profile_user_uuid UUID,
    viewer_user_uuid UUID DEFAULT NULL,
    viewer_ip INET DEFAULT NULL,
    viewer_user_agent TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    existing_view_count INTEGER;
BEGIN
    -- Check if view already exists today (prevent duplicates)
    IF viewer_user_uuid IS NOT NULL THEN
        SELECT COUNT(*) INTO existing_view_count
        FROM profile_views 
        WHERE profile_user_id = profile_user_uuid 
        AND viewer_user_id = viewer_user_uuid 
        AND DATE(viewed_at) = CURRENT_DATE;
    ELSE
        SELECT COUNT(*) INTO existing_view_count
        FROM profile_views 
        WHERE profile_user_id = profile_user_uuid 
        AND ip_address = viewer_ip 
        AND DATE(viewed_at) = CURRENT_DATE;
    END IF;
    
    -- Only insert if no view exists today
    IF existing_view_count = 0 THEN
        INSERT INTO profile_views (
            profile_user_id,
            viewer_user_id,
            ip_address,
            user_agent
        ) VALUES (
            profile_user_uuid,
            viewer_user_uuid,
            viewer_ip,
            viewer_user_agent
        );
    END IF;
    
    -- Get total view count for this profile
    SELECT json_build_object(
        'success', true,
        'total_views', (
            SELECT COUNT(*) 
            FROM profile_views 
            WHERE profile_user_id = profile_user_uuid
        ),
        'unique_views_today', (
            SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text))
            FROM profile_views 
            WHERE profile_user_id = profile_user_uuid 
            AND DATE(viewed_at) = CURRENT_DATE
        )
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get profile view statistics
CREATE OR REPLACE FUNCTION get_profile_view_stats(profile_user_uuid UUID)
RETURNS TABLE (
    total_views BIGINT,
    unique_views_today BIGINT,
    unique_views_this_week BIGINT,
    unique_views_this_month BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM profile_views WHERE profile_user_id = profile_user_uuid) as total_views,
        (SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) 
         FROM profile_views 
         WHERE profile_user_id = profile_user_uuid 
         AND DATE(viewed_at) = CURRENT_DATE) as unique_views_today,
        (SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) 
         FROM profile_views 
         WHERE profile_user_id = profile_user_uuid 
         AND viewed_at >= CURRENT_DATE - INTERVAL '7 days') as unique_views_this_week,
        (SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) 
         FROM profile_views 
         WHERE profile_user_id = profile_user_uuid 
         AND viewed_at >= DATE_TRUNC('month', CURRENT_DATE)) as unique_views_this_month;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- GRANT PERMISSIONS
-- =============================================
GRANT SELECT ON profile_views TO authenticated;
GRANT INSERT ON profile_views TO authenticated;
GRANT EXECUTE ON FUNCTION track_profile_view(UUID, UUID, INET, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_profile_view_stats(UUID) TO authenticated;

-- =============================================
-- VIEW FOR EASY ACCESS
-- =============================================
CREATE OR REPLACE VIEW profile_view_summary AS
SELECT 
    profile_user_id,
    COUNT(*) as total_views,
    COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) as unique_viewers,
    COUNT(CASE WHEN DATE(viewed_at) = CURRENT_DATE THEN 1 END) as views_today,
    COUNT(CASE WHEN viewed_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as views_this_week,
    COUNT(CASE WHEN viewed_at >= DATE_TRUNC('month', CURRENT_DATE) THEN 1 END) as views_this_month
FROM profile_views
GROUP BY profile_user_id;

GRANT SELECT ON profile_view_summary TO authenticated;
