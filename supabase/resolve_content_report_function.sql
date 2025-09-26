-- Missing resolve_content_report function for Phase 3.6 User Reporting System
-- This function is called by ContentModerationService.resolveReport()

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
    
    -- Update daily statistics
    INSERT INTO report_statistics (date, total_reports, reports_by_status)
    VALUES (
        CURRENT_DATE, 
        1,
        jsonb_build_object(action_status, 1)
    )
    ON CONFLICT (date) DO UPDATE SET
        reports_by_status = COALESCE(report_statistics.reports_by_status, '{}'::jsonb) || 
            jsonb_build_object(
                action_status, 
                COALESCE((report_statistics.reports_by_status->>action_status)::integer, 0) + 1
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

-- Grant execute permission
GRANT EXECUTE ON FUNCTION resolve_content_report(UUID, UUID, VARCHAR(50), TEXT) TO authenticated;

COMMENT ON FUNCTION resolve_content_report(UUID, UUID, VARCHAR(50), TEXT) IS 
'Resolves a content report with the specified action and updates all related tables and statistics';