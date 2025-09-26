-- Bridge view for ContentReport interface compatibility
-- Maps database columns to expected service interface

CREATE OR REPLACE VIEW v_content_reports_bridge AS
SELECT 
    cr.id::text as report_id,
    cr.target_id::text as post_id,  -- Maps target_id to post_id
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

-- Alternative view for moderation queue function compatibility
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

-- Grant permissions
GRANT SELECT ON v_content_reports_bridge TO authenticated;
GRANT EXECUTE ON FUNCTION get_moderation_queue(INTEGER, INTEGER) TO authenticated;

-- Comments
COMMENT ON VIEW v_content_reports_bridge IS 'Bridge view that maps content_reports table to ContentReport interface expected by the service';
COMMENT ON FUNCTION get_moderation_queue(INTEGER, INTEGER) IS 'Returns moderation queue with interface-compatible column names';