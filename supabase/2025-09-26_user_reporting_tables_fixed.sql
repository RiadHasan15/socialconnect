-- Phase 3.6 User Reporting & Safety System - TABLES ONLY (FIXED ORDER)
-- Create tables in dependency order to avoid reference errors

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
    message TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT FALSE, -- Internal notes vs messages to reporter
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Report Actions table (depends on content_reports)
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

-- Comments
COMMENT ON TABLE content_reports IS 'User reports of inappropriate content or behavior';
COMMENT ON TABLE admin_messages IS 'Messages between admins and reporters';
COMMENT ON TABLE report_actions IS 'Actions taken on reports by moderators';
COMMENT ON TABLE user_safety_settings IS 'User safety and privacy settings';
COMMENT ON TABLE safety_incidents IS 'Serious safety incidents requiring immediate attention';
COMMENT ON TABLE report_statistics IS 'Daily statistics for reporting system analytics';
