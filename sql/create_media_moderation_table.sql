-- Media Moderation Table
-- Tracks moderation status for all uploaded media files
-- Created: January 3, 2025

CREATE TABLE IF NOT EXISTS media_moderation (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    media_url TEXT NOT NULL,
    media_type TEXT NOT NULL,
    media_index INTEGER NOT NULL DEFAULT 0, -- Index of media in the post's media array
    moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
    moderation_notes TEXT,
    moderated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    moderated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_media_moderation_post_id ON media_moderation(post_id);
CREATE INDEX IF NOT EXISTS idx_media_moderation_status ON media_moderation(moderation_status);
CREATE INDEX IF NOT EXISTS idx_media_moderation_created_at ON media_moderation(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_moderation_moderated_by ON media_moderation(moderated_by);

-- RLS Policies
ALTER TABLE media_moderation ENABLE ROW LEVEL SECURITY;

-- Admins can view and modify all media moderation records
CREATE POLICY "Admins can manage media moderation" ON media_moderation
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND (profiles.is_admin = true OR profiles.creator_mode_status = 'approved')
        )
    );

-- Users can view their own media moderation status (read-only)
CREATE POLICY "Users can view own media moderation" ON media_moderation
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts 
            WHERE posts.id = media_moderation.post_id 
            AND posts.user_id = auth.uid()
        )
    );

-- Function to automatically create media moderation records when posts are created
CREATE OR REPLACE FUNCTION create_media_moderation_records()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create records if media_urls is not null and not empty
    IF NEW.media_urls IS NOT NULL AND array_length(NEW.media_urls, 1) > 0 THEN
        -- Insert a record for each media item
        FOR i IN 1..array_length(NEW.media_urls, 1) LOOP
            INSERT INTO media_moderation (
                post_id,
                media_url,
                media_type,
                media_index
            ) VALUES (
                NEW.id,
                NEW.media_urls[i],
                COALESCE(NEW.media_types[i], 'image'),
                i - 1  -- Convert to 0-based index
            );
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically create media moderation records
DROP TRIGGER IF EXISTS trigger_create_media_moderation ON posts;
CREATE TRIGGER trigger_create_media_moderation
    AFTER INSERT ON posts
    FOR EACH ROW
    EXECUTE FUNCTION create_media_moderation_records();

-- Function to update media moderation records when posts are updated
CREATE OR REPLACE FUNCTION update_media_moderation_records()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete existing records for this post
    DELETE FROM media_moderation WHERE post_id = NEW.id;
    
    -- Create new records if media_urls is not null and not empty
    IF NEW.media_urls IS NOT NULL AND array_length(NEW.media_urls, 1) > 0 THEN
        -- Insert a record for each media item
        FOR i IN 1..array_length(NEW.media_urls, 1) LOOP
            INSERT INTO media_moderation (
                post_id,
                media_url,
                media_type,
                media_index
            ) VALUES (
                NEW.id,
                NEW.media_urls[i],
                COALESCE(NEW.media_types[i], 'image'),
                i - 1  -- Convert to 0-based index
            );
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update media moderation records when posts are updated
DROP TRIGGER IF EXISTS trigger_update_media_moderation ON posts;
CREATE TRIGGER trigger_update_media_moderation
    AFTER UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION update_media_moderation_records();

-- Function to clean up media moderation records when posts are deleted
CREATE OR REPLACE FUNCTION cleanup_media_moderation_records()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete media moderation records for this post
    DELETE FROM media_moderation WHERE post_id = OLD.id;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Trigger to clean up media moderation records when posts are deleted
DROP TRIGGER IF EXISTS trigger_cleanup_media_moderation ON posts;
CREATE TRIGGER trigger_cleanup_media_moderation
    AFTER DELETE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION cleanup_media_moderation_records();

-- Create initial media moderation records for existing posts
-- This will be done in a separate step to avoid complex syntax issues
-- Run this after the table is created:

/*
DO $$
DECLARE
    post_record RECORD;
    media_url TEXT;
    media_type TEXT;
    media_index INTEGER;
BEGIN
    FOR post_record IN 
        SELECT id, media_urls, media_types 
        FROM posts 
        WHERE media_urls IS NOT NULL 
          AND jsonb_array_length(media_urls) > 0
    LOOP
        media_index := 0;
        
        -- Loop through each media URL
        FOR media_url IN 
            SELECT jsonb_array_elements_text(post_record.media_urls)
        LOOP
            -- Get corresponding media type or default to 'image'
            IF post_record.media_types IS NOT NULL 
               AND jsonb_array_length(post_record.media_types) > media_index THEN
                media_type := post_record.media_types->>media_index;
            ELSE
                media_type := 'image';
            END IF;
            
            -- Insert moderation record
            INSERT INTO media_moderation (post_id, media_url, media_type, media_index)
            VALUES (post_record.id, media_url, media_type, media_index)
            ON CONFLICT DO NOTHING;
            
            media_index := media_index + 1;
        END LOOP;
    END LOOP;
END $$;
*/

-- Add comment to table
COMMENT ON TABLE media_moderation IS 'Tracks moderation status for all uploaded media files to ensure content safety and compliance';
COMMENT ON COLUMN media_moderation.moderation_status IS 'Status of media moderation: pending, approved, rejected, or flagged';
COMMENT ON COLUMN media_moderation.media_index IS 'Index of this media item within the post''s media array';
COMMENT ON COLUMN media_moderation.moderation_notes IS 'Optional notes from the moderator about their decision';
