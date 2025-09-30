-- Add access_level field to avatar_templates table
ALTER TABLE avatar_templates ADD COLUMN IF NOT EXISTS access_level TEXT DEFAULT 'all' 
CHECK (access_level IN ('all', 'pro', 'elite', 'creator'));

-- Update existing avatars to have 'all' access level
UPDATE avatar_templates SET access_level = 'all' WHERE access_level IS NULL;