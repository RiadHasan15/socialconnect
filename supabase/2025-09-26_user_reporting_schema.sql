-- Phase 3.6 User Reporting & Safety System
-- Database schema for content reporting and safety features

-- Content Reports table
CREATE TABLE IF NOT EXISTS content_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    target_type VARCHAR(50) NOT NULL CHECK (target_type IN ('post', 'comment', 'message', 'conversation', 'profile', 'tipsnap_comment')),
    target_id UUID NOT NULL,
    reason VARCHAR(100) NOT NULL CHECK (reason IN (
        'spam', 'harassment', 'hate_speech', 'violence', 'nudity', 'fake_news',
        'copyright', 'impersonation', 'scam', 'inappropriate_content', 'other'
    )),
    notes TEXT,
    screenshot_url TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'actioned', 'dismissed')),
    priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action_taken VARCHAR(100),
    action_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Admin Messages table for communication with reporters
CREATE TABLE IF NOT EXISTS admin_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES content_reports(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT FALSE, -- Internal notes vs messages to reporter
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Report Actions table for tracking actions taken
CREATE TABLE IF NOT EXISTS report_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES content_reports(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL CHECK (action_type IN (
        'request_more_info', 'dismiss', 'warn_user', 'remove_content', 
        'ban_user', 'escalate', 'resolve', 'reopen'
    )),
    action_details JSONB,
    performed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Safety Settings table
CREATE TABLE IF NOT EXISTS user_safety_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    auto_hide_reported_content BOOLEAN DEFAULT TRUE,
    receive_safety_notifications BOOLEAN DEFAULT TRUE,
    allow_direct_messages VARCHAR(20) DEFAULT 'everyone' CHECK (allow_direct_messages IN ('everyone', 'followers', 'none')),
    content_filter_level VARCHAR(20) DEFAULT 'medium' CHECK (content_filter_level IN ('low', 'medium', 'high', 'strict')),
    block_keywords TEXT[],
    blocked_users UUID[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Safety Incidents table for tracking safety-related events
CREATE TABLE IF NOT EXISTS safety_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN (
        'harassment', 'threat', 'doxxing', 'cyberbullying', 'hate_speech',
        'violence', 'self_harm', 'child_safety', 'other'
    )),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    content_id UUID,
    content_type VARCHAR(50),
    description TEXT NOT NULL,
    evidence JSONB,
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'closed')),
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Report Statistics table for analytics
CREATE TABLE IF NOT EXISTS report_statistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,
    total_reports INTEGER DEFAULT 0,
    reports_by_type JSONB DEFAULT '{}',
    reports_by_reason JSONB DEFAULT '{}',
    reports_by_status JSONB DEFAULT '{}',
    average_resolution_time INTEGER, -- in minutes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(date)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_reports_reporter_id ON content_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_target_type ON content_reports(target_type);
CREATE INDEX IF NOT EXISTS idx_content_reports_target_id ON content_reports(target_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_status ON content_reports(status);
CREATE INDEX IF NOT EXISTS idx_content_reports_priority ON content_reports(priority);
CREATE INDEX IF NOT EXISTS idx_content_reports_created_at ON content_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_content_reports_assigned_to ON content_reports(assigned_to);

CREATE INDEX IF NOT EXISTS idx_admin_messages_report_id ON admin_messages(report_id);
CREATE INDEX IF NOT EXISTS idx_admin_messages_sender_id ON admin_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_admin_messages_created_at ON admin_messages(created_at);

CREATE INDEX IF NOT EXISTS idx_report_actions_report_id ON report_actions(report_id);
CREATE INDEX IF NOT EXISTS idx_report_actions_action_type ON report_actions(action_type);
CREATE INDEX IF NOT EXISTS idx_report_actions_performed_by ON report_actions(performed_by);
CREATE INDEX IF NOT EXISTS idx_report_actions_created_at ON report_actions(created_at);

CREATE INDEX IF NOT EXISTS idx_user_safety_settings_user_id ON user_safety_settings(user_id);

CREATE INDEX IF NOT EXISTS idx_safety_incidents_incident_type ON safety_incidents(incident_type);
CREATE INDEX IF NOT EXISTS idx_safety_incidents_severity ON safety_incidents(severity);
CREATE INDEX IF NOT EXISTS idx_safety_incidents_status ON safety_incidents(status);
CREATE INDEX IF NOT EXISTS idx_safety_incidents_reporter_id ON safety_incidents(reporter_id);
CREATE INDEX IF NOT EXISTS idx_safety_incidents_target_user_id ON safety_incidents(target_user_id);
CREATE INDEX IF NOT EXISTS idx_safety_incidents_created_at ON safety_incidents(created_at);

CREATE INDEX IF NOT EXISTS idx_report_statistics_date ON report_statistics(date);

-- RLS Policies
ALTER TABLE content_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_safety_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE safety_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_statistics ENABLE ROW LEVEL SECURITY;

-- Content Reports RLS
CREATE POLICY "Users can view their own reports" ON content_reports
    FOR SELECT USING (reporter_id = auth.uid());

CREATE POLICY "Admins can view all reports" ON content_reports
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Users can create reports" ON content_reports
    FOR INSERT WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "Admins can update reports" ON content_reports
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Admin Messages RLS
CREATE POLICY "Users can view messages for their reports" ON admin_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM content_reports cr 
            WHERE cr.id = admin_messages.report_id 
            AND cr.reporter_id = auth.uid()
        )
    );

CREATE POLICY "Admins can view all admin messages" ON admin_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can create admin messages" ON admin_messages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Report Actions RLS
CREATE POLICY "Admins can view all report actions" ON report_actions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can create report actions" ON report_actions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- User Safety Settings RLS
CREATE POLICY "Users can manage their own safety settings" ON user_safety_settings
    FOR ALL USING (user_id = auth.uid());

-- Safety Incidents RLS
CREATE POLICY "Admins can view all safety incidents" ON safety_incidents
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can create safety incidents" ON safety_incidents
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can update safety incidents" ON safety_incidents
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Report Statistics RLS
CREATE POLICY "Admins can view report statistics" ON report_statistics
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "System can insert report statistics" ON report_statistics
    FOR INSERT WITH CHECK (true);


-- View for moderation dashboard
CREATE OR REPLACE VIEW v_moderation_dashboard AS
SELECT 
    'pending' as status,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE priority = 'urgent') as urgent_count,
    COUNT(*) FILTER (WHERE priority = 'high') as high_count,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as recent_count
FROM content_reports
WHERE status = 'pending'
UNION ALL
SELECT 
    'reviewed' as status,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE priority = 'urgent') as urgent_count,
    COUNT(*) FILTER (WHERE priority = 'high') as high_count,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as recent_count
FROM content_reports
WHERE status = 'reviewed'
UNION ALL
SELECT 
    'actioned' as status,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE priority = 'urgent') as urgent_count,
    COUNT(*) FILTER (WHERE priority = 'high') as high_count,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as recent_count
FROM content_reports
WHERE status = 'actioned';

-- Grant permissions
GRANT SELECT ON v_moderation_dashboard TO authenticated;
GRANT SELECT ON v_moderation_dashboard TO anon;

-- Comments
COMMENT ON TABLE content_reports IS 'User reports of inappropriate content or behavior';
COMMENT ON TABLE admin_messages IS 'Messages between admins and reporters';
COMMENT ON TABLE report_actions IS 'Actions taken on reports by moderators';
COMMENT ON TABLE user_safety_settings IS 'User safety and privacy settings';
COMMENT ON TABLE safety_incidents IS 'Serious safety incidents requiring immediate attention';
COMMENT ON TABLE report_statistics IS 'Daily statistics for reporting system analytics';

-- Functions for reporting system (created after tables)

-- Function to create a content report
CREATE OR REPLACE FUNCTION create_content_report(
    p_target_type VARCHAR(50),
    p_target_id UUID,
    p_reason VARCHAR(100),
    p_notes TEXT DEFAULT NULL,
    p_screenshot_url TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    report_id UUID;
    priority_level VARCHAR(20);
BEGIN
    -- Determine priority based on reason
    CASE p_reason
        WHEN 'violence', 'hate_speech', 'harassment' THEN priority_level := 'high';
        WHEN 'nudity', 'scam', 'impersonation' THEN priority_level := 'medium';
        ELSE priority_level := 'low';
    END CASE;
    
    INSERT INTO content_reports (
        reporter_id, target_type, target_id, reason, notes, 
        screenshot_url, priority
    ) VALUES (
        auth.uid(), p_target_type, p_target_id, p_reason, p_notes,
        p_screenshot_url, priority_level
    ) RETURNING id INTO report_id;
    
    -- Log the report creation
    INSERT INTO report_actions (
        report_id, action_type, performed_by
    ) VALUES (
        report_id, 'request_more_info', auth.uid()
    );
    
    RETURN report_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update report status
CREATE OR REPLACE FUNCTION update_report_status(
    p_report_id UUID,
    p_status VARCHAR(20),
    p_action_taken VARCHAR(100) DEFAULT NULL,
    p_action_details JSONB DEFAULT NULL
) RETURNS BOOLEAN AS $$
BEGIN
    UPDATE content_reports 
    SET 
        status = p_status,
        action_taken = p_action_taken,
        action_details = p_action_details,
        reviewed_at = CASE WHEN p_status != 'pending' THEN NOW() ELSE reviewed_at END,
        reviewed_by = CASE WHEN p_status != 'pending' THEN auth.uid() ELSE reviewed_by END,
        updated_at = NOW()
    WHERE id = p_report_id;
    
    -- Log the action
    INSERT INTO report_actions (
        report_id, action_type, action_details, performed_by
    ) VALUES (
        p_report_id, p_status, p_action_details, auth.uid()
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get moderation queue
CREATE OR REPLACE FUNCTION get_moderation_queue(
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0,
    p_status VARCHAR(20) DEFAULT 'pending',
    p_priority VARCHAR(20) DEFAULT NULL
) RETURNS TABLE (
    id UUID,
    reporter_id UUID,
    target_type VARCHAR(50),
    target_id UUID,
    reason VARCHAR(100),
    notes TEXT,
    screenshot_url TEXT,
    status VARCHAR(20),
    priority VARCHAR(20),
    assigned_to UUID,
    created_at TIMESTAMP WITH TIME ZONE,
    reporter_username TEXT,
    reporter_email TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cr.id,
        cr.reporter_id,
        cr.target_type,
        cr.target_id,
        cr.reason,
        cr.notes,
        cr.screenshot_url,
        cr.status,
        cr.priority,
        cr.assigned_to,
        cr.created_at,
        p.username,
        p.email
    FROM content_reports cr
    LEFT JOIN profiles p ON p.id = cr.reporter_id
    WHERE 
        (p_status IS NULL OR cr.status = p_status)
        AND (p_priority IS NULL OR cr.priority = p_priority)
    ORDER BY 
        CASE cr.priority 
            WHEN 'urgent' THEN 1
            WHEN 'high' THEN 2
            WHEN 'medium' THEN 3
            WHEN 'low' THEN 4
        END,
        cr.created_at ASC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get report statistics
CREATE OR REPLACE FUNCTION get_report_statistics(
    p_start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
    p_end_date DATE DEFAULT CURRENT_DATE
) RETURNS TABLE (
    total_reports BIGINT,
    pending_reports BIGINT,
    resolved_reports BIGINT,
    reports_by_type JSONB,
    reports_by_reason JSONB,
    average_resolution_time NUMERIC
) AS $$
DECLARE
    type_stats JSONB;
    reason_stats JSONB;
BEGIN
    -- Get reports by type
    SELECT jsonb_object_agg(target_type, count) INTO type_stats
    FROM (
        SELECT target_type, COUNT(*) as count
        FROM content_reports
        WHERE created_at::date BETWEEN p_start_date AND p_end_date
        GROUP BY target_type
    ) t;
    
    -- Get reports by reason
    SELECT jsonb_object_agg(reason, count) INTO reason_stats
    FROM (
        SELECT reason, COUNT(*) as count
        FROM content_reports
        WHERE created_at::date BETWEEN p_start_date AND p_end_date
        GROUP BY reason
    ) r;
    
    RETURN QUERY
    SELECT 
        COUNT(*) as total_reports,
        COUNT(*) FILTER (WHERE status = 'pending') as pending_reports,
        COUNT(*) FILTER (WHERE status IN ('actioned', 'dismissed')) as resolved_reports,
        COALESCE(type_stats, '{}'::jsonb) as reports_by_type,
        COALESCE(reason_stats, '{}'::jsonb) as reports_by_reason,
        AVG(EXTRACT(EPOCH FROM (reviewed_at - created_at))/60) as average_resolution_time
    FROM content_reports
    WHERE created_at::date BETWEEN p_start_date AND p_end_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user can report (rate limiting)
CREATE OR REPLACE FUNCTION can_user_report(
    p_user_id UUID DEFAULT auth.uid()
) RETURNS BOOLEAN AS $$
DECLARE
    recent_reports INTEGER;
BEGIN
    -- Check reports in last 24 hours
    SELECT COUNT(*) INTO recent_reports
    FROM content_reports
    WHERE reporter_id = p_user_id
    AND created_at > NOW() - INTERVAL '24 hours';
    
    -- Allow max 10 reports per day
    RETURN recent_reports < 10;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
