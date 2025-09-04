-- Create visitor tracking tables for real analytics
-- This replaces the estimated visitor count with actual tracking data

-- Table to track unique visitors
CREATE TABLE IF NOT EXISTS visitor_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL, -- NULL for anonymous visitors
    ip_address INET,
    user_agent TEXT,
    country TEXT,
    city TEXT,
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    first_visit_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_visit_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    visit_count INTEGER DEFAULT 1,
    is_bot BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to track page views
CREATE TABLE IF NOT EXISTS page_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    page_path TEXT NOT NULL,
    page_title TEXT,
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    view_duration INTEGER, -- in seconds
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to track conversion events
CREATE TABLE IF NOT EXISTS conversion_events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL, -- 'registration', 'subscription', 'tip', etc.
    event_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_visitor_sessions_session_id ON visitor_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_visitor_sessions_user_id ON visitor_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_visitor_sessions_first_visit ON visitor_sessions(first_visit_at);
CREATE INDEX IF NOT EXISTS idx_visitor_sessions_last_visit ON visitor_sessions(last_visit_at);
CREATE INDEX IF NOT EXISTS idx_visitor_sessions_is_bot ON visitor_sessions(is_bot);

CREATE INDEX IF NOT EXISTS idx_page_views_session_id ON page_views(session_id);
CREATE INDEX IF NOT EXISTS idx_page_views_user_id ON page_views(user_id);
CREATE INDEX IF NOT EXISTS idx_page_views_page_path ON page_views(page_path);
CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON page_views(created_at);

CREATE INDEX IF NOT EXISTS idx_conversion_events_session_id ON conversion_events(session_id);
CREATE INDEX IF NOT EXISTS idx_conversion_events_user_id ON conversion_events(user_id);
CREATE INDEX IF NOT EXISTS idx_conversion_events_event_type ON conversion_events(event_type);
CREATE INDEX IF NOT EXISTS idx_conversion_events_created_at ON conversion_events(created_at);

-- Function to update visitor session
CREATE OR REPLACE FUNCTION update_visitor_session()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    NEW.last_visit_at = NOW();
    NEW.visit_count = OLD.visit_count + 1;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update visitor session
CREATE TRIGGER trigger_update_visitor_session
    BEFORE UPDATE ON visitor_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_visitor_session();

-- Function to get unique visitors count for a date range
CREATE OR REPLACE FUNCTION get_unique_visitors(
    start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
    end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(DISTINCT session_id)
        FROM visitor_sessions
        WHERE first_visit_at >= start_date
        AND first_visit_at <= end_date
        AND is_bot = FALSE
    );
END;
$$ LANGUAGE plpgsql;

-- Function to get page views count for a date range
CREATE OR REPLACE FUNCTION get_page_views(
    start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
    end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*)
        FROM page_views
        WHERE created_at >= start_date
        AND created_at <= end_date
    );
END;
$$ LANGUAGE plpgsql;

-- RLS Policies
ALTER TABLE visitor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversion_events ENABLE ROW LEVEL SECURITY;

-- Allow admins to read all data
CREATE POLICY "Admins can read all visitor data" ON visitor_sessions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

CREATE POLICY "Admins can read all page views" ON page_views
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

CREATE POLICY "Admins can read all conversion events" ON conversion_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Allow anonymous users to insert visitor data
CREATE POLICY "Anyone can insert visitor sessions" ON visitor_sessions
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can insert page views" ON page_views
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can insert conversion events" ON conversion_events
    FOR INSERT WITH CHECK (true);

-- Allow users to read their own data
CREATE POLICY "Users can read own visitor data" ON visitor_sessions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can read own page views" ON page_views
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can read own conversion events" ON conversion_events
    FOR SELECT USING (user_id = auth.uid());

-- Comments
COMMENT ON TABLE visitor_sessions IS 'Tracks unique visitor sessions and their metadata';
COMMENT ON TABLE page_views IS 'Tracks individual page views within sessions';
COMMENT ON TABLE conversion_events IS 'Tracks conversion events like registrations and subscriptions';
COMMENT ON FUNCTION get_unique_visitors IS 'Returns count of unique visitors for a date range';
COMMENT ON FUNCTION get_page_views IS 'Returns count of page views for a date range';
