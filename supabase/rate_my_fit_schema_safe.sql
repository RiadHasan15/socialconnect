-- Rate My Fit Feature Schema - Safe Version
-- Handles existing objects gracefully

-- ============================================================================
-- DROP EXISTING POLICIES (if they exist)
-- ============================================================================

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public can view approved fit entries" ON fit_entries;
DROP POLICY IF EXISTS "Users can insert their own fit entries" ON fit_entries;
DROP POLICY IF EXISTS "Users can update their own fit entries" ON fit_entries;
DROP POLICY IF EXISTS "Users can delete their own fit entries" ON fit_entries;
DROP POLICY IF EXISTS "Public can view non-revoked fit likes" ON fit_likes;
DROP POLICY IF EXISTS "Authenticated users can insert fit likes" ON fit_likes;
DROP POLICY IF EXISTS "Users can view their own fit likes" ON fit_likes;
DROP POLICY IF EXISTS "Public can view active fit prizes" ON fit_prizes;
DROP POLICY IF EXISTS "Public can view fit leaderboard snapshots" ON fit_leaderboard_snapshots;
DROP POLICY IF EXISTS "Admins can view fit moderation events" ON fit_moderation_events;
DROP POLICY IF EXISTS "Admins can view fit abuse flags" ON fit_abuse_flags;
DROP POLICY IF EXISTS "System can manage fit rate limits" ON fit_rate_limits;
DROP POLICY IF EXISTS "Public can view fit settings" ON fit_settings;

-- ============================================================================
-- TABLES (CREATE IF NOT EXISTS)
-- ============================================================================

-- Fit Entries: User-submitted outfit photos
CREATE TABLE IF NOT EXISTS fit_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    image_url_original TEXT NOT NULL,
    image_url_large TEXT NOT NULL,
    image_url_thumb TEXT NOT NULL,
    promo_link TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'disqualified')),
    month_key TEXT NOT NULL, -- Format: YYYY-MM
    like_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    moderation_notes TEXT,
    image_width INTEGER,
    image_height INTEGER,
    file_size INTEGER, -- bytes
    mime_type TEXT
);

-- Fit Likes: Likes given to entries
CREATE TABLE IF NOT EXISTS fit_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id UUID NOT NULL REFERENCES fit_entries(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_hash TEXT, -- HMAC-hashed IP address
    device_hash TEXT, -- HMAC-hashed device fingerprint
    user_agent TEXT,
    suspicious BOOLEAN NOT NULL DEFAULT FALSE,
    suspicion_reason JSONB,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revoked_at TIMESTAMPTZ,
    revoked_by UUID REFERENCES auth.users(id),
    revoke_reason TEXT
);

-- Fit Prizes: Monthly prizes for winners
CREATE TABLE IF NOT EXISTS fit_prizes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    month_key TEXT NOT NULL, -- Format: YYYY-MM
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    terms_md TEXT, -- Markdown for terms and conditions
    start_at TIMESTAMPTZ NOT NULL,
    end_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Fit Leaderboard Snapshots: Immutable monthly snapshots
CREATE TABLE IF NOT EXISTS fit_leaderboard_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    month_key TEXT NOT NULL,
    data_json JSONB NOT NULL, -- Top entries with counts
    finalized_by UUID NOT NULL REFERENCES auth.users(id),
    finalized_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT
);

-- Fit Moderation Events: Audit trail for moderation actions
CREATE TABLE IF NOT EXISTS fit_moderation_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id UUID NOT NULL REFERENCES fit_entries(id) ON DELETE CASCADE,
    moderator_id UUID NOT NULL REFERENCES auth.users(id),
    action TEXT NOT NULL, -- approve, reject, disqualify, edit, etc.
    notes TEXT,
    previous_status TEXT,
    new_status TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fit Abuse Flags: Flagged suspicious activities
CREATE TABLE IF NOT EXISTS fit_abuse_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    like_id UUID REFERENCES fit_likes(id) ON DELETE CASCADE,
    entry_id UUID REFERENCES fit_entries(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    flag_type TEXT NOT NULL, -- ip_cluster, device_cluster, velocity_spike, etc.
    details_json JSONB,
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    resolver_id UUID REFERENCES auth.users(id),
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fit Rate Limits: Track rate limiting per user/ip/device
CREATE TABLE IF NOT EXISTS fit_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key_type TEXT NOT NULL, -- user, ip, device
    key_value TEXT NOT NULL,
    action_type TEXT NOT NULL, -- like, upload
    count INTEGER NOT NULL DEFAULT 1,
    window_start TIMESTAMPTZ NOT NULL,
    window_end TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fit Settings: Global configuration for the feature
CREATE TABLE IF NOT EXISTS fit_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Fit Entries Indexes
CREATE INDEX IF NOT EXISTS idx_fit_entries_user_id ON fit_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_fit_entries_month_status_likes ON fit_entries(month_key, status, like_count DESC);
CREATE INDEX IF NOT EXISTS idx_fit_entries_status ON fit_entries(status);
CREATE INDEX IF NOT EXISTS idx_fit_entries_created_at ON fit_entries(created_at DESC);

-- Fit Likes Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_fit_likes_entry_user_unique ON fit_likes(entry_id, user_id) WHERE revoked = FALSE;
CREATE INDEX IF NOT EXISTS idx_fit_likes_entry_id ON fit_likes(entry_id);
CREATE INDEX IF NOT EXISTS idx_fit_likes_user_id ON fit_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_fit_likes_ip_hash ON fit_likes(ip_hash);
CREATE INDEX IF NOT EXISTS idx_fit_likes_device_hash ON fit_likes(device_hash);
CREATE INDEX IF NOT EXISTS idx_fit_likes_suspicious ON fit_likes(suspicious) WHERE suspicious = TRUE;
CREATE INDEX IF NOT EXISTS idx_fit_likes_created_at ON fit_likes(created_at DESC);

-- Fit Prizes Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_fit_prizes_month_active ON fit_prizes(month_key) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_fit_prizes_month_key ON fit_prizes(month_key);

-- Fit Moderation Events Indexes
CREATE INDEX IF NOT EXISTS idx_fit_moderation_entry_id ON fit_moderation_events(entry_id);
CREATE INDEX IF NOT EXISTS idx_fit_moderation_created_at ON fit_moderation_events(created_at DESC);

-- Fit Abuse Flags Indexes
CREATE INDEX IF NOT EXISTS idx_fit_abuse_flags_resolved ON fit_abuse_flags(resolved) WHERE resolved = FALSE;
CREATE INDEX IF NOT EXISTS idx_fit_abuse_flags_severity ON fit_abuse_flags(severity);
CREATE INDEX IF NOT EXISTS idx_fit_abuse_flags_created_at ON fit_abuse_flags(created_at DESC);

-- Fit Rate Limits Indexes
CREATE INDEX IF NOT EXISTS idx_fit_rate_limits_key ON fit_rate_limits(key_type, key_value, action_type);
CREATE INDEX IF NOT EXISTS idx_fit_rate_limits_window ON fit_rate_limits(window_end);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_fit_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS trigger_fit_entries_updated_at ON fit_entries;
CREATE TRIGGER trigger_fit_entries_updated_at
    BEFORE UPDATE ON fit_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_fit_updated_at();

DROP TRIGGER IF EXISTS trigger_fit_prizes_updated_at ON fit_prizes;
CREATE TRIGGER trigger_fit_prizes_updated_at
    BEFORE UPDATE ON fit_prizes
    FOR EACH ROW
    EXECUTE FUNCTION update_fit_updated_at();

-- Function to recalculate like_count for an entry
CREATE OR REPLACE FUNCTION recalculate_fit_entry_likes(p_entry_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_count INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM fit_likes
    WHERE entry_id = p_entry_id AND revoked = FALSE;
    
    UPDATE fit_entries
    SET like_count = v_count
    WHERE id = p_entry_id;
    
    RETURN v_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get current month key
CREATE OR REPLACE FUNCTION get_current_month_key()
RETURNS TEXT AS $$
BEGIN
    RETURN TO_CHAR(NOW(), 'YYYY-MM');
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE fit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_leaderboard_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_moderation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_abuse_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE fit_settings ENABLE ROW LEVEL SECURITY;

-- Fit Entries Policies
CREATE POLICY "Public can view approved fit entries"
    ON fit_entries FOR SELECT
    USING (status = 'approved');

CREATE POLICY "Users can insert their own fit entries"
    ON fit_entries FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own fit entries"
    ON fit_entries FOR UPDATE
    USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Users can delete their own fit entries"
    ON fit_entries FOR DELETE
    USING (auth.uid() = user_id);

-- Fit Likes Policies
CREATE POLICY "Public can view non-revoked fit likes"
    ON fit_likes FOR SELECT
    USING (revoked = FALSE);

CREATE POLICY "Authenticated users can insert fit likes"
    ON fit_likes FOR INSERT
    WITH CHECK (auth.uid() = user_id AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can view their own fit likes"
    ON fit_likes FOR SELECT
    USING (auth.uid() = user_id);

-- Fit Prizes Policies
CREATE POLICY "Public can view active fit prizes"
    ON fit_prizes FOR SELECT
    USING (TRUE);

-- Fit Leaderboard Snapshots Policies
CREATE POLICY "Public can view fit leaderboard snapshots"
    ON fit_leaderboard_snapshots FOR SELECT
    USING (TRUE);

-- Fit Moderation Events Policies (Admin only - enforced at API level)
CREATE POLICY "Admins can view fit moderation events"
    ON fit_moderation_events FOR SELECT
    USING (TRUE); -- Additional admin check in API

-- Fit Abuse Flags Policies (Admin only - enforced at API level)
CREATE POLICY "Admins can view fit abuse flags"
    ON fit_abuse_flags FOR SELECT
    USING (TRUE); -- Additional admin check in API

-- Fit Rate Limits Policies (System only - enforced at API level)
CREATE POLICY "System can manage fit rate limits"
    ON fit_rate_limits FOR ALL
    USING (TRUE); -- Enforced at API level

-- Fit Settings Policies
CREATE POLICY "Public can view fit settings"
    ON fit_settings FOR SELECT
    USING (TRUE);

-- ============================================================================
-- INITIAL DATA
-- ============================================================================

-- Insert default settings
INSERT INTO fit_settings (key, value, description) VALUES
    ('moderation_enabled', 'true', 'Whether new entries require moderation approval'),
    ('max_file_size_mb', '3', 'Maximum file size in MB for uploads'),
    ('allowed_mime_types', '["image/jpeg", "image/jpg", "image/png", "image/webp"]', 'Allowed image MIME types'),
    ('min_image_dimensions', '{"width": 400, "height": 400}', 'Minimum image dimensions in pixels'),
    ('rate_limit_likes_per_minute', '10', 'Maximum likes per user per minute'),
    ('rate_limit_likes_per_day_user', '50', 'Maximum likes per user per day'),
    ('rate_limit_likes_per_day_ip', '200', 'Maximum likes per IP per day'),
    ('rate_limit_likes_per_day_device', '150', 'Maximum likes per device per day'),
    ('abuse_detection_enabled', 'true', 'Whether to run anti-abuse detection'),
    ('captcha_threshold', '5', 'Number of likes in session before requiring CAPTCHA')
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE fit_entries IS 'User-submitted outfit photos for Rate My Fit competition';
COMMENT ON TABLE fit_likes IS 'Likes given to fit entries with anti-abuse tracking';
COMMENT ON TABLE fit_prizes IS 'Monthly prizes for Rate My Fit winners';
COMMENT ON TABLE fit_leaderboard_snapshots IS 'Immutable snapshots of monthly leaderboards';
COMMENT ON TABLE fit_moderation_events IS 'Audit trail for all moderation actions';
COMMENT ON TABLE fit_abuse_flags IS 'Flagged suspicious activities for review';
COMMENT ON TABLE fit_rate_limits IS 'Rate limiting tracking per user/ip/device';
COMMENT ON TABLE fit_settings IS 'Global configuration for Rate My Fit feature';

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON fit_entries TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON fit_entries TO authenticated;
GRANT SELECT ON fit_likes TO anon, authenticated;
GRANT INSERT ON fit_likes TO authenticated;
GRANT SELECT ON fit_prizes TO anon, authenticated;
GRANT SELECT ON fit_leaderboard_snapshots TO anon, authenticated;
GRANT SELECT ON fit_settings TO anon, authenticated;
