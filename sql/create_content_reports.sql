-- Content Reports and Moderation System
-- Handles user reports of inappropriate content and admin moderation actions
-- Created: January 3, 2025

-- Create content_reports table
CREATE TABLE IF NOT EXISTS content_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    reported_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    report_reason TEXT NOT NULL CHECK (report_reason IN (
        'inappropriate_content',
        'spam',
        'harassment',
        'hate_speech',
        'violence',
        'copyright_infringement',
        'fake_news',
        'adult_content',
        'other'
    )),
    report_description TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',
        'under_review',
        'resolved_approved',
        'resolved_removed',
        'dismissed'
    )),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Prevent duplicate reports from same user for same post
    UNIQUE(post_id, reported_by)
);

-- Create moderation_actions table
CREATE TABLE IF NOT EXISTS moderation_actions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES content_reports(id) ON DELETE CASCADE,
    moderator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action_type TEXT NOT NULL CHECK (action_type IN (
        'review_started',
        'content_approved',
        'content_removed',
        'user_warned',
        'user_suspended',
        'user_banned',
        'report_dismissed'
    )),
    action_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_content_reports_post_id ON content_reports(post_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_reported_by ON content_reports(reported_by);
CREATE INDEX IF NOT EXISTS idx_content_reports_status ON content_reports(status);
CREATE INDEX IF NOT EXISTS idx_content_reports_created_at ON content_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_report_id ON moderation_actions(report_id);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_moderator_id ON moderation_actions(moderator_id);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_created_at ON moderation_actions(created_at DESC);

-- Create updated_at trigger for content_reports
CREATE OR REPLACE FUNCTION update_content_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_content_reports_updated_at
    BEFORE UPDATE ON content_reports
    FOR EACH ROW
    EXECUTE FUNCTION update_content_reports_updated_at();

-- Enable Row Level Security
ALTER TABLE content_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_actions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for content_reports
-- Users can view their own reports
CREATE POLICY "Users can view their own reports" ON content_reports
    FOR SELECT
    USING (reported_by = auth.uid());

-- Users can create reports
CREATE POLICY "Users can create reports" ON content_reports
    FOR INSERT
    WITH CHECK (reported_by = auth.uid());

-- Admins can view all reports
CREATE POLICY "Admins can view all reports" ON content_reports
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Admins can update report status
CREATE POLICY "Admins can update reports" ON content_reports
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- RLS Policies for moderation_actions
-- Admins can view all moderation actions
CREATE POLICY "Admins can view moderation actions" ON moderation_actions
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Admins can create moderation actions
CREATE POLICY "Admins can create moderation actions" ON moderation_actions
    FOR INSERT
    WITH CHECK (
        moderator_id = auth.uid() AND
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Create a function to get moderation queue
CREATE OR REPLACE FUNCTION get_moderation_queue(
    limit_count INTEGER DEFAULT 50,
    offset_count INTEGER DEFAULT 0
)
RETURNS TABLE (
    report_id UUID,
    post_id UUID,
    post_content TEXT,
    post_author_id UUID,
    post_author_username TEXT,
    post_author_display_name TEXT,
    reported_by_id UUID,
    reported_by_username TEXT,
    report_reason TEXT,
    report_description TEXT,
    status TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cr.id as report_id,
        cr.post_id,
        p.content_text as post_content,
        p.user_id as post_author_id,
        pa.username as post_author_username,
        pa.display_name as post_author_display_name,
        cr.reported_by as reported_by_id,
        rb.username as reported_by_username,
        cr.report_reason,
        cr.report_description,
        cr.status,
        cr.created_at,
        cr.updated_at
    FROM content_reports cr
    JOIN posts p ON cr.post_id = p.id
    JOIN profiles pa ON p.user_id = pa.id
    JOIN profiles rb ON cr.reported_by = rb.id
    WHERE cr.status IN ('pending', 'under_review')
    ORDER BY cr.created_at ASC
    LIMIT limit_count
    OFFSET offset_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to resolve a report
CREATE OR REPLACE FUNCTION resolve_content_report(
    report_uuid UUID,
    moderator_uuid UUID,
    action_type_param TEXT,
    action_reason_param TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    report_record RECORD;
    result JSON;
BEGIN
    -- Get the report
    SELECT * INTO report_record FROM content_reports WHERE id = report_uuid;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'message', 'Report not found');
    END IF;
    
    -- Update report status based on action
    UPDATE content_reports 
    SET 
        status = CASE 
            WHEN action_type_param = 'content_approved' THEN 'resolved_approved'
            WHEN action_type_param = 'content_removed' THEN 'resolved_removed'
            WHEN action_type_param = 'report_dismissed' THEN 'dismissed'
            ELSE 'under_review'
        END,
        updated_at = NOW()
    WHERE id = report_uuid;
    
    -- Create moderation action record
    INSERT INTO moderation_actions (
        report_id,
        moderator_id,
        action_type,
        action_reason
    ) VALUES (
        report_uuid,
        moderator_uuid,
        action_type_param,
        action_reason_param
    );
    
    -- If content is removed, we could add a flag to mark it as moderated
    -- For now, we'll just log the action in the moderation_actions table
    
    RETURN json_build_object('success', true, 'message', 'Report resolved successfully');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT SELECT ON content_reports TO authenticated;
GRANT INSERT ON content_reports TO authenticated;
GRANT SELECT ON moderation_actions TO authenticated;
GRANT EXECUTE ON FUNCTION get_moderation_queue(INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION resolve_content_report(UUID, UUID, TEXT, TEXT) TO authenticated;

-- Create a view for easy access to moderation queue
CREATE OR REPLACE VIEW moderation_queue_view AS
SELECT 
    cr.id as report_id,
    cr.post_id,
    p.content_text as post_content,
    p.user_id as post_author_id,
    pa.username as post_author_username,
    pa.display_name as post_author_display_name,
    cr.reported_by as reported_by_id,
    rb.username as reported_by_username,
    cr.report_reason,
    cr.report_description,
    cr.status,
    cr.created_at,
    cr.updated_at,
    EXTRACT(EPOCH FROM (NOW() - cr.created_at)) / 3600 as hours_ago
FROM content_reports cr
JOIN posts p ON cr.post_id = p.id
JOIN profiles pa ON p.user_id = pa.id
JOIN profiles rb ON cr.reported_by = rb.id
WHERE cr.status IN ('pending', 'under_review')
ORDER BY cr.created_at ASC;

-- Grant access to the view
GRANT SELECT ON moderation_queue_view TO authenticated;
