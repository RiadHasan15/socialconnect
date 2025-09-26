-- Phase 3.6 User Reporting & Safety System - FUNCTIONS, POLICIES & VIEWS
-- Run this AFTER the tables file has been executed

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

-- Functions for reporting system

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
