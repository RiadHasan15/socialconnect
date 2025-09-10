-- TipSnaps (Vertical Video Feature) Schema
-- Created for SocialConnect-Tip platform
-- Restricted to Pro and Elite users only

-- =============================================
-- TIPSNAPS TABLE (Vertical Video Content)
-- =============================================
CREATE TABLE IF NOT EXISTS tipsnaps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    duration INTEGER, -- Duration in seconds
    file_size BIGINT, -- File size in bytes
    video_format TEXT DEFAULT 'mp4', -- video format (mp4, mov, etc.)
    aspect_ratio TEXT DEFAULT '9:16', -- Vertical video aspect ratio
    resolution TEXT, -- e.g., "1080x1920"
    
    -- Content metadata
    hashtags TEXT[] DEFAULT '{}',
    location TEXT,
    
    -- Engagement metrics
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    shares_count INTEGER DEFAULT 0,
    
    -- TipSnaps specific features
    music_track TEXT, -- Background music info (optional)
    original_source TEXT, -- Source if imported from TikTok/Instagram/YouTube
    source_platform TEXT, -- 'tiktok', 'instagram', 'youtube', 'upload'
    
    -- Privacy and access
    is_private BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TipSnaps RLS policies
ALTER TABLE tipsnaps ENABLE ROW LEVEL SECURITY;

-- Public TipSnaps are viewable by everyone (unless private)
CREATE POLICY "Public tipsnaps are viewable by everyone" ON tipsnaps
    FOR SELECT USING (
        is_private = FALSE OR 
        (auth.uid() IS NOT NULL AND auth.uid() = user_id)
    );

-- Only Pro/Elite users can create TipSnaps
CREATE POLICY "Pro/Elite users can create tipsnaps" ON tipsnaps
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

-- Users can update their own TipSnaps
CREATE POLICY "Users can update their own tipsnaps" ON tipsnaps
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own TipSnaps
CREATE POLICY "Users can delete their own tipsnaps" ON tipsnaps
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPSNAPS LIKES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS tipsnaps_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tipsnap_id UUID NOT NULL REFERENCES tipsnaps(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tipsnap_id, user_id)
);

-- TipSnaps likes RLS policies
ALTER TABLE tipsnaps_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view tipsnap likes" ON tipsnaps_likes
    FOR SELECT USING (true);

CREATE POLICY "Users can like tipsnaps" ON tipsnaps_likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike tipsnaps" ON tipsnaps_likes
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPSNAPS COMMENTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS tipsnaps_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tipsnap_id UUID NOT NULL REFERENCES tipsnaps(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    parent_comment_id UUID REFERENCES tipsnaps_comments(id) ON DELETE CASCADE,
    likes_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TipSnaps comments RLS policies
ALTER TABLE tipsnaps_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view tipsnap comments" ON tipsnaps_comments
    FOR SELECT USING (true);

CREATE POLICY "Users can create tipsnap comments" ON tipsnaps_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tipsnap comments" ON tipsnaps_comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tipsnap comments" ON tipsnaps_comments
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPSNAPS VIEWS TABLE (For analytics)
-- =============================================
CREATE TABLE IF NOT EXISTS tipsnaps_views (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tipsnap_id UUID NOT NULL REFERENCES tipsnaps(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL, -- Can be null for anonymous views
    ip_address INET,
    user_agent TEXT,
    view_duration INTEGER, -- How long they watched in seconds
    watched_to_end BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TipSnaps views RLS policies
ALTER TABLE tipsnaps_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view tipsnap analytics" ON tipsnaps_views
    FOR SELECT USING (
        auth.uid() = (
            SELECT user_id FROM tipsnaps WHERE id = tipsnap_id
        )
    );

CREATE POLICY "Anyone can record tipsnap views" ON tipsnaps_views
    FOR INSERT WITH CHECK (true);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================
CREATE INDEX IF NOT EXISTS tipsnaps_user_id_idx ON tipsnaps(user_id);
CREATE INDEX IF NOT EXISTS tipsnaps_created_at_idx ON tipsnaps(created_at DESC);
CREATE INDEX IF NOT EXISTS tipsnaps_likes_count_idx ON tipsnaps(likes_count DESC);
CREATE INDEX IF NOT EXISTS tipsnaps_views_count_idx ON tipsnaps(views_count DESC);
CREATE INDEX IF NOT EXISTS tipsnaps_hashtags_idx ON tipsnaps USING GIN(hashtags);

CREATE INDEX IF NOT EXISTS tipsnaps_likes_tipsnap_id_idx ON tipsnaps_likes(tipsnap_id);
CREATE INDEX IF NOT EXISTS tipsnaps_likes_user_id_idx ON tipsnaps_likes(user_id);

CREATE INDEX IF NOT EXISTS tipsnaps_comments_tipsnap_id_idx ON tipsnaps_comments(tipsnap_id);
CREATE INDEX IF NOT EXISTS tipsnaps_comments_user_id_idx ON tipsnaps_comments(user_id);
CREATE INDEX IF NOT EXISTS tipsnaps_comments_parent_id_idx ON tipsnaps_comments(parent_comment_id);

CREATE INDEX IF NOT EXISTS tipsnaps_views_tipsnap_id_idx ON tipsnaps_views(tipsnap_id);
CREATE INDEX IF NOT EXISTS tipsnaps_views_created_at_idx ON tipsnaps_views(created_at);

-- =============================================
-- FUNCTIONS FOR UPDATING COUNTERS
-- =============================================

-- Function to update TipSnap likes count
CREATE OR REPLACE FUNCTION update_tipsnap_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE tipsnaps 
        SET likes_count = likes_count + 1 
        WHERE id = NEW.tipsnap_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE tipsnaps 
        SET likes_count = likes_count - 1 
        WHERE id = OLD.tipsnap_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Function to update TipSnap comments count
CREATE OR REPLACE FUNCTION update_tipsnap_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE tipsnaps 
        SET comments_count = comments_count + 1 
        WHERE id = NEW.tipsnap_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE tipsnaps 
        SET comments_count = comments_count - 1 
        WHERE id = OLD.tipsnap_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- TRIGGERS
-- =============================================

-- Trigger to update likes count
CREATE TRIGGER tipsnap_likes_count_trigger
    AFTER INSERT OR DELETE ON tipsnaps_likes
    FOR EACH ROW
    EXECUTE FUNCTION update_tipsnap_likes_count();

-- Trigger to update comments count
CREATE TRIGGER tipsnap_comments_count_trigger
    AFTER INSERT OR DELETE ON tipsnaps_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_tipsnap_comments_count();

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tipsnaps_updated_at_trigger
    BEFORE UPDATE ON tipsnaps
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER tipsnaps_comments_updated_at_trigger
    BEFORE UPDATE ON tipsnaps_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- ADDITIONAL UTILITY FUNCTIONS
-- =============================================

-- Function to increment view count
CREATE OR REPLACE FUNCTION increment_tipsnap_views(tipsnap_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE tipsnaps 
    SET views_count = views_count + 1 
    WHERE id = tipsnap_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get trending TipSnaps
CREATE OR REPLACE FUNCTION get_trending_tipsnaps(days_back INTEGER DEFAULT 7, result_limit INTEGER DEFAULT 20)
RETURNS TABLE (
    id UUID,
    title TEXT,
    description TEXT,
    video_url TEXT,
    thumbnail_url TEXT,
    likes_count INTEGER,
    views_count INTEGER,
    comments_count INTEGER,
    trend_score NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.title,
        t.description,
        t.video_url,
        t.thumbnail_url,
        t.likes_count,
        t.views_count,
        t.comments_count,
        -- Calculate trend score based on engagement and recency
        (t.likes_count * 3 + t.comments_count * 5 + t.views_count * 0.1) * 
        (1 / EXTRACT(EPOCH FROM (NOW() - t.created_at)) * 86400) AS trend_score
    FROM tipsnaps t
    WHERE t.created_at >= NOW() - INTERVAL '%s days' || days_back
        AND t.is_private = FALSE
    ORDER BY trend_score DESC
    LIMIT result_limit;
END;
$$ LANGUAGE plpgsql;
