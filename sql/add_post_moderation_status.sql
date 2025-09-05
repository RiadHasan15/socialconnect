-- Add moderation status columns to posts table
-- This allows posts to be hidden when media is rejected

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
