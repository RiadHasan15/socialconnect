-- TipSnaps Tips Management Functions
-- Functions for managing tip counts and operations

-- =============================================
-- TIPSNAPS TIPS TABLE
-- =============================================

-- Create the tipsnaps_tips table if it doesn't exist
CREATE TABLE IF NOT EXISTS tipsnaps_tips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tipsnap_id UUID NOT NULL REFERENCES tipsnaps(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on tipsnaps_tips
ALTER TABLE tipsnaps_tips ENABLE ROW LEVEL SECURITY;

-- RLS policies for tipsnaps_tips
CREATE POLICY "Users can view tipsnap tips" ON tipsnaps_tips
    FOR SELECT USING (true);

CREATE POLICY "Users can create tipsnap tips" ON tipsnaps_tips
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can view their own tips" ON tipsnaps_tips
    FOR SELECT USING (
        auth.uid() = sender_id OR 
        auth.uid() = recipient_id
    );

-- =============================================
-- INCREMENT/DECREMENT TIP COUNTS
-- =============================================

-- Increment TipSnap tips count
CREATE OR REPLACE FUNCTION increment_tipsnap_tips(tipsnap_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE tipsnaps 
  SET tips_received = COALESCE(tips_received, 0) + 1,
      updated_at = NOW()
  WHERE id = tipsnap_id;
END;
$$ LANGUAGE plpgsql;

-- Decrement TipSnap tips count
CREATE OR REPLACE FUNCTION decrement_tipsnap_tips(tipsnap_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE tipsnaps 
  SET tips_received = GREATEST(COALESCE(tips_received, 0) - 1, 0),
      updated_at = NOW()
  WHERE id = tipsnap_id;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- ADD TIPS_RECEIVED COLUMN TO TIPSNAPS TABLE
-- =============================================

-- Add tips_received column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tipsnaps' AND column_name = 'tips_received'
    ) THEN
        ALTER TABLE tipsnaps ADD COLUMN tips_received INTEGER DEFAULT 0;
    END IF;
END $$;

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Index for tip queries
CREATE INDEX IF NOT EXISTS idx_tipsnaps_tips_tipsnap_id ON tipsnaps_tips(tipsnap_id);
CREATE INDEX IF NOT EXISTS idx_tipsnaps_tips_sender_id ON tipsnaps_tips(sender_id);
CREATE INDEX IF NOT EXISTS idx_tipsnaps_tips_recipient_id ON tipsnaps_tips(recipient_id);
CREATE INDEX IF NOT EXISTS idx_tipsnaps_tips_created_at ON tipsnaps_tips(created_at DESC);

-- =============================================
-- TIPSNAPS TIPS STATS FUNCTIONS
-- =============================================

-- Get total tips received for a TipSnap
CREATE OR REPLACE FUNCTION get_tipsnap_total_tips(tipsnap_id UUID)
RETURNS DECIMAL(10,2) AS $$
DECLARE
    total DECIMAL(10,2);
BEGIN
    SELECT COALESCE(SUM(amount), 0) INTO total
    FROM tipsnaps_tips
    WHERE tipsnap_id = get_tipsnap_total_tips.tipsnap_id;
    
    RETURN total;
END;
$$ LANGUAGE plpgsql;

-- Get tip statistics for a user
CREATE OR REPLACE FUNCTION get_user_tipsnap_stats(user_id UUID)
RETURNS TABLE(
    total_tips_received DECIMAL(10,2),
    total_tips_sent DECIMAL(10,2),
    tipsnap_count INTEGER,
    avg_tip_amount DECIMAL(10,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(CASE WHEN recipient_id = user_id THEN amount ELSE 0 END), 0) as total_tips_received,
        COALESCE(SUM(CASE WHEN sender_id = user_id THEN amount ELSE 0 END), 0) as total_tips_sent,
        COUNT(DISTINCT CASE WHEN recipient_id = user_id THEN tipsnap_id END)::INTEGER as tipsnap_count,
        COALESCE(AVG(CASE WHEN recipient_id = user_id THEN amount END), 0) as avg_tip_amount
    FROM tipsnaps_tips
    WHERE recipient_id = user_id OR sender_id = user_id;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- TIPSNAPS TIPS ANALYTICS VIEW
-- =============================================

-- Create view for TipSnap tip analytics
CREATE OR REPLACE VIEW tipsnaps_tips_analytics AS
SELECT 
    t.id as tipsnap_id,
    t.title,
    t.user_id as creator_id,
    p.username as creator_username,
    p.display_name as creator_display_name,
    COUNT(tt.id) as total_tips,
    COALESCE(SUM(tt.amount), 0) as total_amount,
    COALESCE(AVG(tt.amount), 0) as avg_tip_amount,
    MIN(tt.created_at) as first_tip_date,
    MAX(tt.created_at) as last_tip_date
FROM tipsnaps t
LEFT JOIN tipsnaps_tips tt ON t.id = tt.tipsnap_id
LEFT JOIN profiles p ON t.user_id = p.id
GROUP BY t.id, t.title, t.user_id, p.username, p.display_name;

-- =============================================
-- RECENT TIPS VIEW
-- =============================================

-- Create view for recent tips across all TipSnaps
CREATE OR REPLACE VIEW recent_tipsnaps_tips AS
SELECT 
    tt.*,
    t.title as tipsnap_title,
    t.thumbnail_url as tipsnap_thumbnail,
    sender.username as sender_username,
    sender.display_name as sender_display_name,
    sender.avatar_url as sender_avatar,
    recipient.username as recipient_username,
    recipient.display_name as recipient_display_name,
    recipient.avatar_url as recipient_avatar
FROM tipsnaps_tips tt
JOIN tipsnaps t ON tt.tipsnap_id = t.id
JOIN profiles sender ON tt.sender_id = sender.id
JOIN profiles recipient ON tt.recipient_id = recipient.id
ORDER BY tt.created_at DESC
LIMIT 100;

-- =============================================
-- TIPSNAPS TIPS TRIGGERS
-- =============================================

-- Trigger to update tips count when a tip is inserted
CREATE OR REPLACE FUNCTION update_tipsnap_tips_count()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the tips_received count on the tipsnap
    UPDATE tipsnaps 
    SET tips_received = (
        SELECT COUNT(*) 
        FROM tipsnaps_tips 
        WHERE tipsnap_id = NEW.tipsnap_id
    ),
    updated_at = NOW()
    WHERE id = NEW.tipsnap_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_tipsnap_tips_count ON tipsnaps_tips;
CREATE TRIGGER trigger_update_tipsnap_tips_count
    AFTER INSERT ON tipsnaps_tips
    FOR EACH ROW
    EXECUTE FUNCTION update_tipsnap_tips_count();

-- =============================================
-- TIPSNAPS TIPS CLEANUP
-- =============================================

-- Function to clean up orphaned tips (if needed)
CREATE OR REPLACE FUNCTION cleanup_orphaned_tipsnaps_tips()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM tipsnaps_tips 
    WHERE tipsnap_id NOT IN (SELECT id FROM tipsnaps);
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
