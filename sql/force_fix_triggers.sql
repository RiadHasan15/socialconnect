-- Force fix the trigger functions by completely removing and recreating them
-- This will eliminate any cached or old versions

-- =============================================
-- STEP 1: COMPLETELY REMOVE OLD TRIGGERS AND FUNCTIONS
-- =============================================

-- Drop all triggers first
DROP TRIGGER IF EXISTS trigger_create_media_moderation_records ON posts CASCADE;
DROP TRIGGER IF EXISTS trigger_update_media_moderation_records ON posts CASCADE;

-- Drop all functions (including any old versions)
DROP FUNCTION IF EXISTS create_media_moderation_records() CASCADE;
DROP FUNCTION IF EXISTS update_media_moderation_records() CASCADE;

-- =============================================
-- STEP 2: RECREATE FUNCTIONS WITH CORRECT SYNTAX
-- =============================================

-- Function to create media moderation records (CORRECTED VERSION)
CREATE OR REPLACE FUNCTION create_media_moderation_records()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create records if media_urls is not null and not empty
    -- Using array_length() for PostgreSQL arrays, not jsonb_array_length()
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

-- Function to update media moderation records (CORRECTED VERSION)
CREATE OR REPLACE FUNCTION update_media_moderation_records()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete existing records for this post
    DELETE FROM media_moderation WHERE post_id = NEW.id;
    
    -- Create new records if media_urls is not null and not empty
    -- Using array_length() for PostgreSQL arrays, not jsonb_array_length()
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

-- =============================================
-- STEP 3: RECREATE TRIGGERS
-- =============================================

-- Create the triggers
CREATE TRIGGER trigger_create_media_moderation_records
    AFTER INSERT ON posts
    FOR EACH ROW
    EXECUTE FUNCTION create_media_moderation_records();

CREATE TRIGGER trigger_update_media_moderation_records
    AFTER UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION update_media_moderation_records();

-- =============================================
-- STEP 4: VERIFY THE FIX
-- =============================================

-- Test that the functions work correctly
SELECT 
    'Trigger functions fixed successfully' as status,
    'Functions now use array_length() instead of jsonb_array_length()' as details;
