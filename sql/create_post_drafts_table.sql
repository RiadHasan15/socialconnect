-- POST DRAFTS TABLE
-- ===============================================
-- This table stores draft posts that users can save and return to later

CREATE TABLE IF NOT EXISTS post_drafts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT,
    draft_content TEXT,
    content_text TEXT,
    media_urls JSONB DEFAULT '[]',
    media_types JSONB DEFAULT '[]',
    is_premium BOOLEAN DEFAULT FALSE,
    pay_per_post_price DECIMAL(10,2),
    location TEXT,
    hashtags TEXT[] DEFAULT '{}',
    is_scheduled BOOLEAN DEFAULT FALSE,
    scheduled_for TIMESTAMP WITH TIME ZONE,
    embed_url TEXT,
    social_media_platform TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_post_drafts_user_id ON post_drafts(user_id);
CREATE INDEX IF NOT EXISTS idx_post_drafts_created_at ON post_drafts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_drafts_updated_at ON post_drafts(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_drafts_scheduled ON post_drafts(is_scheduled, scheduled_for);

-- Enable RLS (Row Level Security)
ALTER TABLE post_drafts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own drafts" ON post_drafts
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own drafts" ON post_drafts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own drafts" ON post_drafts
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own drafts" ON post_drafts
    FOR DELETE USING (auth.uid() = user_id);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_post_drafts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_post_drafts_updated_at_trigger
    BEFORE UPDATE ON post_drafts
    FOR EACH ROW
    EXECUTE FUNCTION update_post_drafts_updated_at();

-- Function to clean up old drafts (older than 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_drafts()
RETURNS void AS $$
BEGIN
    DELETE FROM post_drafts 
    WHERE created_at < NOW() - INTERVAL '30 days'
    AND is_scheduled = FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON post_drafts TO authenticated;