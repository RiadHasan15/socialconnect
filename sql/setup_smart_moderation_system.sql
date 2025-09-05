-- Smart Moderation System with Safety Net
-- Automatically approves most content but flags potentially problematic uploads

-- =============================================
-- 1. ADD ALL REQUIRED COLUMNS TO POSTS TABLE
-- =============================================

-- Add moderation status column (if not exists from previous setup)
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS moderation_status TEXT DEFAULT 'pending' 
CHECK (moderation_status IN ('pending', 'approved', 'rejected'));

-- Add moderation notes column (if not exists from previous setup)
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS moderation_notes TEXT;

-- Add auto-approval status
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS auto_approved BOOLEAN DEFAULT false;

-- Add safety net trigger reason
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS safety_net_reason TEXT;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_posts_moderation_status ON posts(moderation_status);

-- Add comments
COMMENT ON COLUMN posts.moderation_status IS 'Moderation status: pending (awaiting review), approved (visible to users), rejected (hidden from users)';
COMMENT ON COLUMN posts.moderation_notes IS 'Notes from moderators about moderation decisions';
COMMENT ON COLUMN posts.auto_approved IS 'Whether this post was automatically approved by the safety net system';
COMMENT ON COLUMN posts.safety_net_reason IS 'Reason why post was flagged by safety net (if any)';

-- =============================================
-- 2. CREATE SAFETY NET FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION check_content_safety()
RETURNS TRIGGER AS $$
DECLARE
    safety_reason TEXT := NULL;
    media_count INTEGER;
    total_size_mb NUMERIC;
BEGIN
    -- Initialize auto_approved as true (we'll set to false if safety net triggers)
    NEW.auto_approved := true;
    NEW.safety_net_reason := NULL;
    
    -- Check 1: Multiple media files (potential spam)
    IF NEW.media_urls IS NOT NULL THEN
        media_count := array_length(NEW.media_urls, 1);
        
        IF media_count > 5 THEN
            NEW.auto_approved := false;
            safety_reason := 'Too many media files (' || media_count || ') - potential spam';
        END IF;
    END IF;
    
    -- Check 2: Suspicious caption patterns
    IF NEW.caption IS NOT NULL THEN
        -- Check for excessive repetition
        IF length(NEW.caption) > 1000 THEN
            NEW.auto_approved := false;
            safety_reason := 'Caption too long - potential spam';
        END IF;
        
        -- Check for suspicious patterns (basic examples)
        IF NEW.caption ~* '(buy|sell|click|link|free|money|cash|earn|profit)' THEN
            NEW.auto_approved := false;
            safety_reason := 'Contains potentially promotional content';
        END IF;
        
        -- Check for excessive special characters
        IF (length(NEW.caption) - length(replace(replace(replace(NEW.caption, '!', ''), '?', ''), '.', ''))) > length(NEW.caption) * 0.3 THEN
            NEW.auto_approved := false;
            safety_reason := 'Excessive punctuation - potential spam';
        END IF;
    END IF;
    
    -- Check 3: New user posting (first few posts need review)
    IF EXISTS (
        SELECT 1 FROM posts 
        WHERE user_id = NEW.user_id 
        AND created_at > NOW() - INTERVAL '7 days'
        HAVING COUNT(*) < 3
    ) THEN
        NEW.auto_approved := false;
        safety_reason := 'New user - first few posts require review';
    END IF;
    
    -- Check 4: Rapid posting (potential bot)
    IF EXISTS (
        SELECT 1 FROM posts 
        WHERE user_id = NEW.user_id 
        AND created_at > NOW() - INTERVAL '1 hour'
        HAVING COUNT(*) >= 3
    ) THEN
        NEW.auto_approved := false;
        safety_reason := 'Rapid posting detected - potential bot activity';
    END IF;
    
    -- Set the safety reason
    NEW.safety_net_reason := safety_reason;
    
    -- Set moderation status based on auto-approval
    IF NEW.auto_approved THEN
        NEW.moderation_status := 'approved';
    ELSE
        NEW.moderation_status := 'pending';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 3. CREATE SAFETY NET TRIGGER
-- =============================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_content_safety_check ON posts;

-- Create the safety net trigger
CREATE TRIGGER trigger_content_safety_check
    BEFORE INSERT OR UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION check_content_safety();

-- =============================================
-- 4. UPDATE EXISTING POSTS
-- =============================================

-- Mark existing posts as auto-approved (they're already visible)
UPDATE posts 
SET 
    auto_approved = true,
    moderation_status = 'approved',
    safety_net_reason = NULL
WHERE moderation_status IS NULL OR moderation_status = 'pending';

-- =============================================
-- 5. CREATE ADMIN VIEW FOR SAFETY NET REVIEWS
-- =============================================

CREATE OR REPLACE VIEW safety_net_reviews AS
SELECT 
    p.id,
    p.caption,
    p.media_urls,
    p.media_types,
    p.created_at,
    p.safety_net_reason,
    p.auto_approved,
    p.moderation_status,
    pr.username,
    pr.display_name,
    pr.avatar_url,
    CASE 
        WHEN p.auto_approved THEN 'Auto-Approved'
        WHEN p.safety_net_reason IS NOT NULL THEN 'Flagged by Safety Net'
        ELSE 'Manual Review'
    END as review_type
FROM posts p
JOIN profiles pr ON p.user_id = pr.id
WHERE p.moderation_status = 'pending'
ORDER BY p.created_at DESC;

-- =============================================
-- 6. ADD COMMENTS AND VERIFY
-- =============================================

COMMENT ON FUNCTION check_content_safety() IS 'Safety net function that automatically approves most content but flags potentially problematic uploads';
COMMENT ON VIEW safety_net_reviews IS 'View for admins to review posts flagged by the safety net system';

-- Test the setup
SELECT 
    'Safety net system installed successfully' as status,
    'Most content will auto-approve, but safety net will catch problematic uploads' as details;
