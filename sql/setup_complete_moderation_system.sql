-- Complete Media Moderation System Setup
-- This script sets up both post moderation status and fixes trigger functions

-- =============================================
-- 1. ADD POST MODERATION STATUS COLUMNS
-- =============================================

-- Add moderation status column
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS moderation_status TEXT DEFAULT 'pending' 
CHECK (moderation_status IN ('pending', 'approved', 'rejected'));

-- Add moderation notes column
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS moderation_notes TEXT;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_posts_moderation_status ON posts(moderation_status);

-- Update existing posts to have approved status (since they're already visible)
UPDATE posts 
SET moderation_status = 'approved' 
WHERE moderation_status = 'pending' OR moderation_status IS NULL;

-- Add comment to explain the column
COMMENT ON COLUMN posts.moderation_status IS 'Moderation status: pending (awaiting review), approved (visible to users), rejected (hidden from users)';
COMMENT ON COLUMN posts.moderation_notes IS 'Notes from moderators about moderation decisions';

-- =============================================
-- 2. FIX MEDIA MODERATION TRIGGER FUNCTIONS
-- =============================================

-- Drop existing triggers and functions
DROP TRIGGER IF EXISTS trigger_create_media_moderation_records ON posts;
DROP TRIGGER IF EXISTS trigger_update_media_moderation_records ON posts;
DROP FUNCTION IF EXISTS create_media_moderation_records();
DROP FUNCTION IF EXISTS update_media_moderation_records();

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

-- Create triggers
CREATE TRIGGER trigger_create_media_moderation_records
    AFTER INSERT ON posts
    FOR EACH ROW
    EXECUTE FUNCTION create_media_moderation_records();

CREATE TRIGGER trigger_update_media_moderation_records
    AFTER UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION update_media_moderation_records();

-- Add comments
COMMENT ON FUNCTION create_media_moderation_records() IS 'Automatically creates media moderation records when new posts are created';
COMMENT ON FUNCTION update_media_moderation_records() IS 'Updates media moderation records when posts are modified';

-- =============================================
-- 3. VERIFY SETUP
-- =============================================

-- Test the setup
SELECT 
    'Posts with moderation status' as check_type,
    COUNT(*) as count
FROM posts 
WHERE moderation_status IS NOT NULL

UNION ALL

SELECT 
    'Media moderation records' as check_type,
    COUNT(*) as count
FROM media_moderation

UNION ALL

SELECT 
    'Approved posts' as check_type,
    COUNT(*) as count
FROM posts 
WHERE moderation_status = 'approved';
