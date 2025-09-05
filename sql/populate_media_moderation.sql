-- Populate Media Moderation Table with Existing Posts
-- Run this AFTER creating the media_moderation table
-- This script will add all existing media to the moderation queue

DO $$
DECLARE
    post_record RECORD;
    media_url TEXT;
    media_type TEXT;
    media_index INTEGER;
BEGIN
    -- Loop through all posts that have media
    FOR post_record IN 
        SELECT id, media_urls, media_types 
        FROM posts 
        WHERE media_urls IS NOT NULL 
          AND array_length(media_urls, 1) > 0
    LOOP
        media_index := 0;
        
        -- Loop through each media URL in the post
        FOR media_url IN 
            SELECT unnest(post_record.media_urls)
        LOOP
            -- Get corresponding media type or default to 'image'
            IF post_record.media_types IS NOT NULL 
               AND array_length(post_record.media_types, 1) > media_index THEN
                media_type := post_record.media_types[media_index + 1]; -- PostgreSQL arrays are 1-indexed
            ELSE
                media_type := 'image';
            END IF;
            
            -- Insert moderation record (skip if already exists)
            INSERT INTO media_moderation (post_id, media_url, media_type, media_index)
            VALUES (post_record.id, media_url, media_type, media_index)
            ON CONFLICT DO NOTHING;
            
            media_index := media_index + 1;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE 'Media moderation records created for existing posts';
END $$;

-- Check how many records were created
SELECT 
    COUNT(*) as total_media_items,
    COUNT(CASE WHEN moderation_status = 'pending' THEN 1 END) as pending_review,
    COUNT(CASE WHEN moderation_status = 'approved' THEN 1 END) as approved,
    COUNT(CASE WHEN moderation_status = 'rejected' THEN 1 END) as rejected
FROM media_moderation;
