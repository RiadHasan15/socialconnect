-- SocialConnect-Tip: Profile Photo Views Table
-- Created: September 2, 2025
-- Description: Tracks view counts for user profile photos

-- =============================================
-- PROFILE PHOTO VIEWS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS profile_photo_views (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    view_count INTEGER DEFAULT 0 NOT NULL,
    last_viewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, photo_url)
);

-- Profile photo views RLS policies
ALTER TABLE profile_photo_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view photo view counts" ON profile_photo_views
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own photo views" ON profile_photo_views
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own photo views" ON profile_photo_views
    FOR UPDATE USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_profile_photo_views_user_id ON profile_photo_views(user_id);
CREATE INDEX IF NOT EXISTS idx_profile_photo_views_photo_url ON profile_photo_views(photo_url);

-- Trigger for updated_at
CREATE TRIGGER update_profile_photo_views_updated_at
    BEFORE UPDATE ON profile_photo_views
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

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
