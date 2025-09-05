-- Fix media moderation trigger functions to use correct PostgreSQL array syntax
-- This script drops and recreates the trigger functions with proper array handling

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

-- Add comment
COMMENT ON FUNCTION create_media_moderation_records() IS 'Automatically creates media moderation records when new posts are created';
COMMENT ON FUNCTION update_media_moderation_records() IS 'Updates media moderation records when posts are modified';
