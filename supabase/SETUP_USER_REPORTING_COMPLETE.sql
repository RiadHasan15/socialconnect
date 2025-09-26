-- Master Setup Script for User Reporting & Safety System (Phase 3.6)
-- This script sets up the complete reporting schema in the correct order

-- =====================================================
-- STEP 1: Create Tables
-- =====================================================

-- 1. Content Reports table (no dependencies)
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

-- 2. User Safety Settings table (no dependencies)
CREATE TABLE IF NOT EXISTS user_safety_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    auto_hide_reported_content BOOLEAN DEFAULT TRUE,
    receive_safety_notifications BOOLEAN DEFAULT TRUE,
    allow_direct_messages VARCHAR(20) DEFAULT 'everyone' CHECK (allow_direct_messages IN ('everyone', 'followers', 'none')),
    content_filter_level VARCHAR(20) DEFAULT 'medium' CHECK (content_filter_level IN ('low', 'medium', 'high', 'strict')),
    block_keywords TEXT[],
    blocked_users UUID[],
    abuse_signal_score INTEGER DEFAULT 0 CHECK (abuse_signal_score >= 0 AND abuse_signal_score <= 100),
    is_blocked BOOLEAN DEFAULT FALSE,
    block_reason TEXT,
    block_expires TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 3. Safety Incidents table (no dependencies)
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

-- 4. Report Statistics table (no dependencies)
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

-- 5. Admin Messages table (depends on content_reports)
CREATE TABLE IF NOT EXISTS admin_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES content_reports(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    recipient_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    action_type VARCHAR(50),
    is_internal BOOLEAN DEFAULT FALSE, -- Internal notes vs messages to reporter
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Report Actions table (depends on content_reports)
CREATE TABLE IF NOT EXISTS report_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES content_reports(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL CHECK (action_type IN (
        'content_approved', 'content_removed', 'user_warned', 'user_banned', 'report_dismissed',
        'request_more_info', 'dismiss', 'warn_user', 'remove_content', 
        'ban_user', 'escalate', 'resolve', 'reopen'
    )),
    action_details JSONB,
    performed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- STEP 2: Create Indexes
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_content_reports_reporter_id ON content_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_target_type ON content_reports(target_type);
CREATE INDEX IF NOT EXISTS idx_content_reports_target_id ON content_reports(target_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_status ON content_reports(status);
CREATE INDEX IF NOT EXISTS idx_content_reports_priority ON content_reports(priority);
CREATE INDEX IF NOT EXISTS idx_content_reports_created_at ON content_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_content_reports_assigned_to ON content_reports(assigned_to);

CREATE INDEX IF NOT EXISTS idx_admin_messages_report_id ON admin_messages(report_id);
CREATE INDEX IF NOT EXISTS idx_admin_messages_sender_id ON admin_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_admin_messages_recipient_id ON admin_messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_admin_messages_created_at ON admin_messages(created_at);

CREATE INDEX IF NOT EXISTS idx_report_actions_report_id ON report_actions(report_id);
CREATE INDEX IF NOT EXISTS idx_report_actions_action_type ON report_actions(action_type);
CREATE INDEX IF NOT EXISTS idx_report_actions_performed_by ON report_actions(performed_by);
CREATE INDEX IF NOT EXISTS idx_report_actions_created_at ON report_actions(created_at);

-- =====================================================
-- STEP 3: Enable RLS and Create Policies
-- =====================================================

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
        recipient_id = auth.uid() OR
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

-- =====================================================
-- STEP 4: Create Functions
-- =====================================================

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
    
    RETURN report_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to resolve a content report  
CREATE OR REPLACE FUNCTION resolve_content_report(
    report_uuid UUID,
    moderator_uuid UUID,
    action_type_param VARCHAR(50),
    action_reason_param TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
    report_record content_reports%ROWTYPE;
    action_status VARCHAR(20);
    result JSONB;
BEGIN
    -- Get the report
    SELECT * INTO report_record 
    FROM content_reports 
    WHERE id = report_uuid;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Report not found'
        );
    END IF;
    
    -- Determine final status based on action type
    CASE action_type_param
        WHEN 'content_approved' THEN action_status := 'dismissed';
        WHEN 'content_removed', 'user_warned', 'user_banned' THEN action_status := 'actioned';
        WHEN 'report_dismissed' THEN action_status := 'dismissed';
        ELSE action_status := 'reviewed';
    END CASE;
    
    -- Update the report
    UPDATE content_reports 
    SET 
        status = action_status,
        action_taken = action_type_param,
        action_details = CASE 
            WHEN action_reason_param IS NOT NULL 
            THEN jsonb_build_object('reason', action_reason_param)
            ELSE NULL 
        END,
        reviewed_at = NOW(),
        reviewed_by = moderator_uuid,
        updated_at = NOW()
    WHERE id = report_uuid;
    
    -- Log the action
    INSERT INTO report_actions (
        report_id, 
        action_type, 
        action_details,
        performed_by
    ) VALUES (
        report_uuid,
        action_type_param,
        CASE 
            WHEN action_reason_param IS NOT NULL 
            THEN jsonb_build_object('reason', action_reason_param)
            ELSE NULL 
        END,
        moderator_uuid
    );
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Report resolved successfully',
        'report_id', report_uuid,
        'action_type', action_type_param,
        'status', action_status
    );
    
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'message', 'Error resolving report: ' || SQLERRM
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 5: Create Bridge View and Moderation Queue Function
-- =====================================================

-- Bridge view for ContentReport interface compatibility
CREATE OR REPLACE VIEW v_content_reports_bridge AS
SELECT 
    cr.id::text as report_id,
    cr.target_id::text as post_id,
    COALESCE(p.content_text, p.caption, '') as post_content,
    COALESCE(p.user_id::text, '') as post_author_id,
    COALESCE(author.username, '') as post_author_username,
    COALESCE(author.display_name, author.username, '') as post_author_display_name,
    cr.reporter_id::text as reported_by_id,
    COALESCE(reporter.username, '') as reported_by_username,
    cr.reason as report_reason,
    COALESCE(cr.notes, '') as report_description,
    cr.status,
    cr.created_at::text,
    cr.updated_at::text,
    EXTRACT(EPOCH FROM (NOW() - cr.created_at)) / 3600 as hours_ago
FROM content_reports cr
LEFT JOIN posts p ON cr.target_id = p.id AND cr.target_type = 'post'
LEFT JOIN profiles reporter ON cr.reporter_id = reporter.id
LEFT JOIN profiles author ON p.user_id = author.id;

-- Moderation queue function with interface compatibility
CREATE OR REPLACE FUNCTION get_moderation_queue(
    limit_count INTEGER DEFAULT 50,
    offset_count INTEGER DEFAULT 0
) RETURNS TABLE (
    report_id TEXT,
    post_id TEXT,
    post_content TEXT,
    post_author_id TEXT,
    post_author_username TEXT,
    post_author_display_name TEXT,
    reported_by_id TEXT,
    reported_by_username TEXT,
    report_reason TEXT,
    report_description TEXT,
    status TEXT,
    created_at TEXT,
    updated_at TEXT,
    hours_ago NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        vcr.report_id,
        vcr.post_id,
        vcr.post_content,
        vcr.post_author_id,
        vcr.post_author_username,
        vcr.post_author_display_name,
        vcr.reported_by_id,
        vcr.reported_by_username,
        vcr.report_reason,
        vcr.report_description,
        vcr.status,
        vcr.created_at,
        vcr.updated_at,
        vcr.hours_ago
    FROM v_content_reports_bridge vcr
    WHERE vcr.status = 'pending'
    ORDER BY vcr.hours_ago DESC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- STEP 6: Grant Permissions
-- =====================================================

GRANT SELECT ON v_content_reports_bridge TO authenticated;
GRANT EXECUTE ON FUNCTION create_content_report(VARCHAR(50), UUID, VARCHAR(100), TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION resolve_content_report(UUID, UUID, VARCHAR(50), TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_moderation_queue(INTEGER, INTEGER) TO authenticated;

-- =====================================================
-- Success Message
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 User Reporting & Safety System Setup Complete!';
    RAISE NOTICE '';
    RAISE NOTICE '✅ All tables created with proper relationships';
    RAISE NOTICE '✅ RLS policies enabled for security';
    RAISE NOTICE '✅ Functions created for report management';
    RAISE NOTICE '✅ Bridge view created for interface compatibility';
    RAISE NOTICE '✅ Permissions granted appropriately';
    RAISE NOTICE '';
    RAISE NOTICE 'The Phase 3.6 User Reporting System is now ready to use!';
END
$$;