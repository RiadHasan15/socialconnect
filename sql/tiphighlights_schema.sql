-- TipHighlights (Profile Video Feature - Pro/Elite Only)
-- Profile video highlights system with tier-based restrictions

-- =============================================
-- TIPHIGHLIGHTS TABLE
-- =============================================

-- Create the tiphighlights table
CREATE TABLE IF NOT EXISTS tiphighlights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    duration INTEGER, -- Duration in seconds
    file_size BIGINT, -- File size in bytes
    video_format VARCHAR(10), -- mp4, mov, avi, webm
    aspect_ratio VARCHAR(10), -- 9:16, 16:9, 1:1
    resolution VARCHAR(20), -- 1080x1920, 1920x1080
    file_name VARCHAR(255),
    original_source TEXT, -- Original URL if imported
    source_platform VARCHAR(20), -- tiktok, instagram, youtube, upload
    category VARCHAR(50) DEFAULT 'general', -- general, best_moments, behind_scenes, etc.
    is_pinned BOOLEAN DEFAULT false,
    is_private BOOLEAN DEFAULT false,
    is_featured BOOLEAN DEFAULT false, -- Featured on profile
    display_order INTEGER DEFAULT 0,
    expiration_date TIMESTAMP WITH TIME ZONE, -- Optional expiration
    likes_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    tips_received INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on tiphighlights
ALTER TABLE tiphighlights ENABLE ROW LEVEL SECURITY;

-- RLS policies for tiphighlights
CREATE POLICY "Users can view public tiphighlights" ON tiphighlights
    FOR SELECT USING (is_private = false);

CREATE POLICY "Users can view their own tiphighlights" ON tiphighlights
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Pro/Elite users can create tiphighlights" ON tiphighlights
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

CREATE POLICY "Users can update their own tiphighlights" ON tiphighlights
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tiphighlights" ON tiphighlights
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPHIGHLIGHTS CATEGORIES TABLE
-- =============================================

-- Create categories table for organizing highlights
CREATE TABLE IF NOT EXISTS tiphighlights_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, name)
);

-- Enable RLS on tiphighlights_categories
ALTER TABLE tiphighlights_categories ENABLE ROW LEVEL SECURITY;

-- RLS policies for tiphighlights_categories
CREATE POLICY "Users can view their own categories" ON tiphighlights_categories
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Pro/Elite users can create categories" ON tiphighlights_categories
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

CREATE POLICY "Users can update their own categories" ON tiphighlights_categories
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own categories" ON tiphighlights_categories
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPHIGHLIGHTS LIKES TABLE
-- =============================================

-- Create likes table for tiphighlights
CREATE TABLE IF NOT EXISTS tiphighlights_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    highlight_id UUID NOT NULL REFERENCES tiphighlights(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (highlight_id, user_id) -- A user can only like a highlight once
);

-- Enable RLS on tiphighlights_likes
ALTER TABLE tiphighlights_likes ENABLE ROW LEVEL SECURITY;

-- RLS policies for tiphighlights_likes
CREATE POLICY "Users can view highlight likes" ON tiphighlights_likes
    FOR SELECT USING (true);

CREATE POLICY "Users can like highlights" ON tiphighlights_likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike their own highlight likes" ON tiphighlights_likes
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPHIGHLIGHTS COMMENTS TABLE
-- =============================================

-- Create comments table for tiphighlights
CREATE TABLE IF NOT EXISTS tiphighlights_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    highlight_id UUID NOT NULL REFERENCES tiphighlights(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    parent_comment_id UUID REFERENCES tiphighlights_comments(id) ON DELETE CASCADE,
    likes_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on tiphighlights_comments
ALTER TABLE tiphighlights_comments ENABLE ROW LEVEL SECURITY;

-- RLS policies for tiphighlights_comments
CREATE POLICY "Users can view highlight comments" ON tiphighlights_comments
    FOR SELECT USING (true);

CREATE POLICY "Users can create highlight comments" ON tiphighlights_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own highlight comments" ON tiphighlights_comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own highlight comments" ON tiphighlights_comments
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- TIPHIGHLIGHTS TIPS TABLE
-- =============================================

-- Create tips table for tiphighlights
CREATE TABLE IF NOT EXISTS tiphighlights_tips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    highlight_id UUID NOT NULL REFERENCES tiphighlights(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on tiphighlights_tips
ALTER TABLE tiphighlights_tips ENABLE ROW LEVEL SECURITY;

-- RLS policies for tiphighlights_tips
CREATE POLICY "Users can view highlight tips" ON tiphighlights_tips
    FOR SELECT USING (true);

CREATE POLICY "Users can create highlight tips" ON tiphighlights_tips
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- =============================================
-- TIPHIGHLIGHTS MANAGEMENT FUNCTIONS
-- =============================================

-- Function to check if user can create highlights (Pro/Elite only)
CREATE OR REPLACE FUNCTION can_create_tiphighlights(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = user_id 
        AND plan IN ('pro', 'elite', 'creator')
    );
END;
$$ LANGUAGE plpgsql;

-- Function to get user's highlight limit based on tier
CREATE OR REPLACE FUNCTION get_tiphighlights_limit(user_id UUID)
RETURNS INTEGER AS $$
DECLARE
    user_plan TEXT;
BEGIN
    SELECT plan INTO user_plan
    FROM profiles
    WHERE id = user_id;
    
    RETURN CASE 
        WHEN user_plan = 'creator' THEN 100
        WHEN user_plan = 'elite' THEN 50
        WHEN user_plan = 'pro' THEN 25
        ELSE 0
    END;
END;
$$ LANGUAGE plpgsql;

-- Function to increment highlight likes count
CREATE OR REPLACE FUNCTION increment_tiphighlight_likes(highlight_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET likes_count = likes_count + 1,
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to decrement highlight likes count
CREATE OR REPLACE FUNCTION decrement_tiphighlight_likes(highlight_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET likes_count = GREATEST(likes_count - 1, 0),
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to increment highlight comments count
CREATE OR REPLACE FUNCTION increment_tiphighlight_comments(highlight_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET comments_count = comments_count + 1,
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to decrement highlight comments count
CREATE OR REPLACE FUNCTION decrement_tiphighlight_comments(highlight_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET comments_count = GREATEST(comments_count - 1, 0),
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to increment highlight tips count
CREATE OR REPLACE FUNCTION increment_tiphighlight_tips(highlight_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET tips_received = tips_received + 1,
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to increment highlight views count
CREATE OR REPLACE FUNCTION increment_tiphighlight_views(highlight_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET views_count = views_count + 1,
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to update highlight display order
CREATE OR REPLACE FUNCTION update_tiphighlight_order(
    highlight_id UUID,
    new_order INTEGER
) RETURNS void AS $$
BEGIN
    UPDATE tiphighlights 
    SET display_order = new_order,
        updated_at = NOW()
    WHERE id = highlight_id;
END;
$$ LANGUAGE plpgsql;

-- Function to pin/unpin highlight
CREATE OR REPLACE FUNCTION toggle_tiphighlight_pin(
    highlight_id UUID,
    user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    current_pinned BOOLEAN;
    new_pinned BOOLEAN;
BEGIN
    -- Get current pinned status
    SELECT is_pinned INTO current_pinned
    FROM tiphighlights
    WHERE id = highlight_id AND user_id = toggle_tiphighlight_pin.user_id;
    
    -- Toggle pinned status
    new_pinned := NOT current_pinned;
    
    -- Update highlight
    UPDATE tiphighlights 
    SET is_pinned = new_pinned,
        updated_at = NOW()
    WHERE id = highlight_id AND user_id = toggle_tiphighlight_pin.user_id;
    
    RETURN new_pinned;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- TRIGGERS FOR AUTOMATIC COUNT UPDATES
-- =============================================

-- Trigger to update likes count on insert
CREATE OR REPLACE FUNCTION handle_tiphighlight_like_insert()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM increment_tiphighlight_likes(NEW.highlight_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tiphighlight_like_on_insert ON tiphighlights_likes;
CREATE TRIGGER tiphighlight_like_on_insert
    AFTER INSERT ON tiphighlights_likes
    FOR EACH ROW EXECUTE FUNCTION handle_tiphighlight_like_insert();

-- Trigger to update likes count on delete
CREATE OR REPLACE FUNCTION handle_tiphighlight_like_delete()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM decrement_tiphighlight_likes(OLD.highlight_id);
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tiphighlight_like_on_delete ON tiphighlights_likes;
CREATE TRIGGER tiphighlight_like_on_delete
    AFTER DELETE ON tiphighlights_likes
    FOR EACH ROW EXECUTE FUNCTION handle_tiphighlight_like_delete();

-- Trigger to update comments count on insert
CREATE OR REPLACE FUNCTION handle_tiphighlight_comment_insert()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM increment_tiphighlight_comments(NEW.highlight_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tiphighlight_comment_on_insert ON tiphighlights_comments;
CREATE TRIGGER tiphighlight_comment_on_insert
    AFTER INSERT ON tiphighlights_comments
    FOR EACH ROW EXECUTE FUNCTION handle_tiphighlight_comment_insert();

-- Trigger to update comments count on delete
CREATE OR REPLACE FUNCTION handle_tiphighlight_comment_delete()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM decrement_tiphighlight_comments(OLD.highlight_id);
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tiphighlight_comment_on_delete ON tiphighlights_comments;
CREATE TRIGGER tiphighlight_comment_on_delete
    AFTER DELETE ON tiphighlights_comments
    FOR EACH ROW EXECUTE FUNCTION handle_tiphighlight_comment_delete();

-- Trigger to update tips count on insert
CREATE OR REPLACE FUNCTION handle_tiphighlight_tip_insert()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM increment_tiphighlight_tips(NEW.highlight_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tiphighlight_tip_on_insert ON tiphighlights_tips;
CREATE TRIGGER tiphighlight_tip_on_insert
    AFTER INSERT ON tiphighlights_tips
    FOR EACH ROW EXECUTE FUNCTION handle_tiphighlight_tip_insert();

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Indexes for tiphighlights queries
CREATE INDEX IF NOT EXISTS idx_tiphighlights_user_id ON tiphighlights(user_id);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_display_order ON tiphighlights(user_id, display_order);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_pinned ON tiphighlights(user_id, is_pinned);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_category ON tiphighlights(user_id, category);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_created_at ON tiphighlights(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_private ON tiphighlights(is_private) WHERE is_private = false;

-- Indexes for likes
CREATE INDEX IF NOT EXISTS idx_tiphighlights_likes_highlight_id ON tiphighlights_likes(highlight_id);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_likes_user_id ON tiphighlights_likes(user_id);

-- Indexes for comments
CREATE INDEX IF NOT EXISTS idx_tiphighlights_comments_highlight_id ON tiphighlights_comments(highlight_id);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_comments_user_id ON tiphighlights_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_comments_parent ON tiphighlights_comments(parent_comment_id);

-- Indexes for tips
CREATE INDEX IF NOT EXISTS idx_tiphighlights_tips_highlight_id ON tiphighlights_tips(highlight_id);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_tips_sender ON tiphighlights_tips(sender_id);
CREATE INDEX IF NOT EXISTS idx_tiphighlights_tips_recipient ON tiphighlights_tips(recipient_id);

-- =============================================
-- DEFAULT CATEGORIES
-- =============================================

-- Insert default categories for existing Pro/Elite users
INSERT INTO tiphighlights_categories (user_id, name, description, display_order, is_default)
SELECT 
    p.id,
    'Best Moments',
    'Your most memorable highlights',
    1,
    true
FROM profiles p
WHERE p.plan IN ('pro', 'elite', 'creator')
ON CONFLICT (user_id, name) DO NOTHING;

INSERT INTO tiphighlights_categories (user_id, name, description, display_order, is_default)
SELECT 
    p.id,
    'Behind the Scenes',
    'Behind the scenes content',
    2,
    false
FROM profiles p
WHERE p.plan IN ('pro', 'elite', 'creator')
ON CONFLICT (user_id, name) DO NOTHING;

INSERT INTO tiphighlights_categories (user_id, name, description, display_order, is_default)
SELECT 
    p.id,
    'Tutorials',
    'Educational content',
    3,
    false
FROM profiles p
WHERE p.plan IN ('pro', 'elite', 'creator')
ON CONFLICT (user_id, name) DO NOTHING;
