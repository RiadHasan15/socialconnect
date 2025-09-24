-- TipSnaps Comment Management Functions
-- Functions for managing comment counts and likes

-- =============================================
-- INCREMENT/DECREMENT COMMENT COUNTS
-- =============================================

-- Increment TipSnap comments count
CREATE OR REPLACE FUNCTION increment_tipsnap_comments(tipsnap_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE tipsnaps 
  SET comments_count = comments_count + 1,
      updated_at = NOW()
  WHERE id = tipsnap_id;
END;
$$ LANGUAGE plpgsql;

-- Decrement TipSnap comments count
CREATE OR REPLACE FUNCTION decrement_tipsnap_comments(tipsnap_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE tipsnaps 
  SET comments_count = GREATEST(comments_count - 1, 0),
      updated_at = NOW()
  WHERE id = tipsnap_id;
END;
$$ LANGUAGE plpgsql;

-- Increment TipSnap comment likes count
CREATE OR REPLACE FUNCTION increment_tipsnap_comment_likes(comment_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE tipsnaps_comments 
  SET likes_count = likes_count + 1,
      updated_at = NOW()
  WHERE id = comment_id;
END;
$$ LANGUAGE plpgsql;

-- Decrement TipSnap comment likes count
CREATE OR REPLACE FUNCTION decrement_tipsnap_comment_likes(comment_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE tipsnaps_comments 
  SET likes_count = GREATEST(likes_count - 1, 0),
      updated_at = NOW()
  WHERE id = comment_id;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- TIPSNAP COMMENT LIKES TABLE
-- =============================================

-- Create the tipsnaps_comment_likes table if it doesn't exist
CREATE TABLE IF NOT EXISTS tipsnaps_comment_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    comment_id UUID NOT NULL REFERENCES tipsnaps_comments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure a user can only like a comment once
    UNIQUE(comment_id, user_id)
);

-- Enable RLS on tipsnaps_comment_likes
ALTER TABLE tipsnaps_comment_likes ENABLE ROW LEVEL SECURITY;

-- RLS policies for tipsnaps_comment_likes
CREATE POLICY "Users can view comment likes" ON tipsnaps_comment_likes
    FOR SELECT USING (true);

CREATE POLICY "Users can create comment likes" ON tipsnaps_comment_likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comment likes" ON tipsnaps_comment_likes
    FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Index for comment likes queries
CREATE INDEX IF NOT EXISTS idx_tipsnaps_comment_likes_comment_id ON tipsnaps_comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_tipsnaps_comment_likes_user_id ON tipsnaps_comment_likes(user_id);

-- Index for comment queries
CREATE INDEX IF NOT EXISTS idx_tipsnaps_comments_tipsnap_id ON tipsnaps_comments(tipsnap_id);
CREATE INDEX IF NOT EXISTS idx_tipsnaps_comments_parent_comment_id ON tipsnaps_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_tipsnaps_comments_created_at ON tipsnaps_comments(created_at DESC);
