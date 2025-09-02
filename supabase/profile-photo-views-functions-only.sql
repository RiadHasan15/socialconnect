-- SocialConnect-Tip: Profile Photo Views Helper Functions
-- Created: September 2, 2025
-- Description: Helper functions for efficient photo view count operations
-- Run this if you only need to add/update the functions

-- =============================================
-- HELPER FUNCTIONS FOR BETTER PERFORMANCE
-- =============================================

-- Function to increment view count (upsert operation)
CREATE OR REPLACE FUNCTION increment_photo_view_count(p_user_id UUID, p_photo_url TEXT)
RETURNS VOID AS $$
BEGIN
    INSERT INTO profile_photo_views (user_id, photo_url, view_count, last_viewed_at)
    VALUES (p_user_id, p_photo_url, 1, NOW())
    ON CONFLICT (user_id, photo_url)
    DO UPDATE SET 
        view_count = profile_photo_views.view_count + 1,
        last_viewed_at = NOW(),
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get view counts for multiple photos
CREATE OR REPLACE FUNCTION get_photo_view_counts(p_user_id UUID, p_photo_urls TEXT[])
RETURNS TABLE(photo_url TEXT, view_count INTEGER) AS $$
BEGIN
    RETURN QUERY
    SELECT ppv.photo_url, ppv.view_count
    FROM profile_photo_views ppv
    WHERE ppv.user_id = p_user_id 
    AND ppv.photo_url = ANY(p_photo_urls);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION increment_photo_view_count(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_photo_view_counts(UUID, TEXT[]) TO authenticated;
