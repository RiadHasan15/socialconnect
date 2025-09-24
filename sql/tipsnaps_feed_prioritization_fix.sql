-- Fix for TipSnaps Feed Prioritization Algorithm
-- Resolves parameter name conflicts

-- Drop the problematic function first
DROP FUNCTION IF EXISTS get_prioritized_tipsnaps_feed(UUID, INTEGER, INTEGER);

-- Recreate the function with fixed parameter names
CREATE OR REPLACE FUNCTION get_prioritized_tipsnaps_feed(
    target_user_id UUID,
    page_limit INTEGER DEFAULT 20,
    page_offset INTEGER DEFAULT 0
) RETURNS TABLE(
    tipsnap_id UUID,
    title TEXT,
    description TEXT,
    video_url TEXT,
    thumbnail_url TEXT,
    duration INTEGER,
    created_at TIMESTAMP WITH TIME ZONE,
    user_id UUID,
    username TEXT,
    display_name TEXT,
    avatar_url TEXT,
    user_plan TEXT,
    is_verified BOOLEAN,
    is_creator BOOLEAN,
    likes_count INTEGER,
    comments_count INTEGER,
    tips_received INTEGER,
    views_count INTEGER,
    engagement_score DECIMAL(10,2),
    priority_tier TEXT,
    feed_position INTEGER
) AS $$
DECLARE
    user_plan TEXT;
    creator_tier_weight DECIMAL(5,2);
    pro_tier_weight DECIMAL(5,2);
    elite_tier_weight DECIMAL(5,2);
    free_tier_weight DECIMAL(5,2);
BEGIN
    -- Get user's plan for personalization (only if target_user_id is provided)
    IF target_user_id IS NOT NULL THEN
        SELECT p.plan INTO user_plan
        FROM profiles p
        WHERE p.id = target_user_id;
    END IF;
    
    -- Set tier weights (higher tiers get more visibility)
    creator_tier_weight := 2.5;
    elite_tier_weight := 2.0;
    pro_tier_weight := 1.5;
    free_tier_weight := 1.0;
    
    RETURN QUERY
    WITH prioritized_tipsnaps AS (
        SELECT 
            t.id as tipsnap_id,
            t.title,
            t.description,
            t.video_url,
            t.thumbnail_url,
            t.duration,
            t.created_at,
            t.user_id,
            p.username,
            p.display_name,
            p.avatar_url,
            p.plan as user_plan,
            p.is_verified,
            p.is_creator,
            COALESCE(t.likes_count, 0) as likes_count,
            COALESCE(t.comments_count, 0) as comments_count,
            COALESCE(t.tips_received, 0) as tips_received,
            COALESCE(t.views_count, 0) as views_count,
            calculate_tipsnap_engagement_score(t.id) as engagement_score,
            CASE 
                WHEN p.plan = 'creator' THEN 'creator'
                WHEN p.plan = 'elite' THEN 'elite'
                WHEN p.plan = 'pro' THEN 'pro'
                ELSE 'free'
            END as priority_tier,
            -- Calculate final score with tier weighting
            (
                calculate_tipsnap_engagement_score(t.id) * 
                CASE 
                    WHEN p.plan = 'creator' THEN creator_tier_weight
                    WHEN p.plan = 'elite' THEN elite_tier_weight
                    WHEN p.plan = 'pro' THEN pro_tier_weight
                    ELSE free_tier_weight
                END
            ) as final_score
        FROM tipsnaps t
        JOIN profiles p ON t.user_id = p.id
        WHERE t.is_private = false
        AND t.created_at > NOW() - INTERVAL '7 days' -- Only show recent content
        ORDER BY 
            -- Primary sort: Final weighted score
            (
                calculate_tipsnap_engagement_score(t.id) * 
                CASE 
                    WHEN p.plan = 'creator' THEN creator_tier_weight
                    WHEN p.plan = 'elite' THEN elite_tier_weight
                    WHEN p.plan = 'pro' THEN pro_tier_weight
                    ELSE free_tier_weight
                END
            ) DESC,
            -- Secondary sort: Recent content
            t.created_at DESC
        LIMIT page_limit OFFSET page_offset
    )
    SELECT 
        pt.tipsnap_id,
        pt.title,
        pt.description,
        pt.video_url,
        pt.thumbnail_url,
        pt.duration,
        pt.created_at,
        pt.user_id,
        pt.username,
        pt.display_name,
        pt.avatar_url,
        pt.user_plan,
        pt.is_verified,
        pt.is_creator,
        pt.likes_count,
        pt.comments_count,
        pt.tips_received,
        pt.views_count,
        pt.engagement_score,
        pt.priority_tier,
        ROW_NUMBER() OVER (ORDER BY pt.final_score DESC)::INTEGER as feed_position
    FROM prioritized_tipsnaps pt;
END;
$$ LANGUAGE plpgsql;
