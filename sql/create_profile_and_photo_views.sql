-- Profile Views and Photo Views Tracking System
-- Created: January 3, 2025
-- Description: Separate tracking for profile views and individual photo views

-- =============================================
-- PROFILE VIEWS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS profile_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    viewer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous views
    ip_address INET, -- Track anonymous views by IP
    user_agent TEXT, -- Browser/device info
    viewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Prevent duplicate views from same user/IP in same day
    UNIQUE(profile_user_id, viewer_user_id, DATE(viewed_at)),
    UNIQUE(profile_user_id, ip_address, DATE(viewed_at))
);

-- =============================================
-- PHOTO VIEWS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS photo_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    photo_url TEXT NOT NULL,
    photo_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    viewer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous views
    ip_address INET, -- Track anonymous views by IP
    user_agent TEXT, -- Browser/device info
    viewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Prevent duplicate views from same user/IP in same day
    UNIQUE(photo_url, viewer_user_id, DATE(viewed_at)),
    UNIQUE(photo_url, ip_address, DATE(viewed_at))
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Profile views indexes
CREATE INDEX IF NOT EXISTS idx_profile_views_profile_user_id ON profile_views(profile_user_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_viewer_user_id ON profile_views(viewer_user_id);
CREATE INDEX IF NOT EXISTS idx_profile_views_viewed_at ON profile_views(viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_views_date ON profile_views(DATE(viewed_at));

-- Photo views indexes
CREATE INDEX IF NOT EXISTS idx_photo_views_photo_url ON photo_views(photo_url);
CREATE INDEX IF NOT EXISTS idx_photo_views_photo_owner_id ON photo_views(photo_owner_id);
CREATE INDEX IF NOT EXISTS idx_photo_views_viewer_user_id ON photo_views(viewer_user_id);
CREATE INDEX IF NOT EXISTS idx_photo_views_viewed_at ON photo_views(viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_photo_views_date ON photo_views(DATE(viewed_at));

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

-- Enable RLS
ALTER TABLE profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE photo_views ENABLE ROW LEVEL SECURITY;

-- Profile views policies
CREATE POLICY "Anyone can view profile view counts" ON profile_views
    FOR SELECT USING (true);

CREATE POLICY "Anyone can create profile views" ON profile_views
    FOR INSERT WITH CHECK (true);

-- Photo views policies
CREATE POLICY "Anyone can view photo view counts" ON photo_views
    FOR SELECT USING (true);

CREATE POLICY "Anyone can create photo views" ON photo_views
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
BEGIN
    -- Try to insert the view (will fail silently if duplicate due to unique constraint)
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
    ) ON CONFLICT DO NOTHING;
    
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

-- Function to track photo view
CREATE OR REPLACE FUNCTION track_photo_view(
    photo_url_param TEXT,
    photo_owner_uuid UUID,
    viewer_user_uuid UUID DEFAULT NULL,
    viewer_ip INET DEFAULT NULL,
    viewer_user_agent TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    -- Try to insert the view (will fail silently if duplicate due to unique constraint)
    INSERT INTO photo_views (
        photo_url,
        photo_owner_id,
        viewer_user_id,
        ip_address,
        user_agent
    ) VALUES (
        photo_url_param,
        photo_owner_uuid,
        viewer_user_uuid,
        viewer_ip,
        viewer_user_agent
    ) ON CONFLICT DO NOTHING;
    
    -- Get total view count for this photo
    SELECT json_build_object(
        'success', true,
        'total_views', (
            SELECT COUNT(*) 
            FROM photo_views 
            WHERE photo_url = photo_url_param
        ),
        'unique_views_today', (
            SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text))
            FROM photo_views 
            WHERE photo_url = photo_url_param 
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
         WHERE profile_views 
         WHERE profile_user_id = profile_user_uuid 
         AND viewed_at >= DATE_TRUNC('month', CURRENT_DATE)) as unique_views_this_month;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get photo view statistics
CREATE OR REPLACE FUNCTION get_photo_view_stats(photo_url_param TEXT)
RETURNS TABLE (
    total_views BIGINT,
    unique_views_today BIGINT,
    unique_views_this_week BIGINT,
    unique_views_this_month BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM photo_views WHERE photo_url = photo_url_param) as total_views,
        (SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) 
         FROM photo_views 
         WHERE photo_url = photo_url_param 
         AND DATE(viewed_at) = CURRENT_DATE) as unique_views_today,
        (SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) 
         FROM photo_views 
         WHERE photo_url = photo_url_param 
         AND viewed_at >= CURRENT_DATE - INTERVAL '7 days') as unique_views_this_week,
        (SELECT COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) 
         FROM photo_views 
         WHERE photo_url = photo_url_param 
         AND viewed_at >= DATE_TRUNC('month', CURRENT_DATE)) as unique_views_this_month;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- GRANT PERMISSIONS
-- =============================================

-- Grant permissions to authenticated users
GRANT SELECT ON profile_views TO authenticated;
GRANT INSERT ON profile_views TO authenticated;
GRANT SELECT ON photo_views TO authenticated;
GRANT INSERT ON photo_views TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION track_profile_view(UUID, UUID, INET, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION track_photo_view(TEXT, UUID, UUID, INET, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_profile_view_stats(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_photo_view_stats(TEXT) TO authenticated;

-- =============================================
-- VIEWS FOR EASY ACCESS
-- =============================================

-- Profile view summary view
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

-- Photo view summary view
CREATE OR REPLACE VIEW photo_view_summary AS
SELECT 
    photo_url,
    photo_owner_id,
    COUNT(*) as total_views,
    COUNT(DISTINCT COALESCE(viewer_user_id::text, ip_address::text)) as unique_viewers,
    COUNT(CASE WHEN DATE(viewed_at) = CURRENT_DATE THEN 1 END) as views_today,
    COUNT(CASE WHEN viewed_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as views_this_week,
    COUNT(CASE WHEN viewed_at >= DATE_TRUNC('month', CURRENT_DATE) THEN 1 END) as views_this_month
FROM photo_views
GROUP BY photo_url, photo_owner_id;

-- Grant access to views
GRANT SELECT ON profile_view_summary TO authenticated;
GRANT SELECT ON photo_view_summary TO authenticated;
