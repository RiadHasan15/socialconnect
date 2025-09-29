import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../helpers/apiAuth';
import { supabaseAdmin } from '../../../helpers/supabaseServer';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { status, target_type, limit = '50' } = req.query as Record<string, string>;

    let query = supabaseAdmin
      .from('content_reports')
      .select(`
        *,
        profiles!content_reports_reporter_id_fkey (
          username,
          display_name,
          avatar_url
        )
      `)
      .order('created_at', { ascending: false })
      .limit(parseInt(limit));

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    if (target_type && target_type !== 'all') {
      query = query.eq('target_type', target_type);
    }

    const { data: reports, error } = await query;

    if (error) {
      console.error('Error fetching content reports:', error);
      return res.status(500).json({ error: 'Failed to fetch content reports' });
    }

    // Transform the data to match AdminMessage format
    const transformedReports = (reports || []).map(report => ({
      id: report.id,
      admin_response: report.admin_notes,
      created_at: report.created_at,
      message: report.description || 'No description provided',
      post_id: report.target_type === 'post' ? report.target_id : null,
      priority: report.priority || 'medium',
      refund_request_id: null,
      responded_at: report.reviewed_at,
      responded_by: report.reviewed_by,
      status: report.status || 'pending',
      title: `${report.reason} - ${report.target_type}`,
      type: 'content_report',
      updated_at: report.updated_at,
      user_id: report.reporter_id,
      content_reports: [report],
      user_profile: report.profiles,
    }));

    // Calculate stats
    const stats = {
      total: transformedReports.length,
      pending: transformedReports.filter(r => r.status === 'pending').length,
      resolved: transformedReports.filter(r => r.status === 'resolved').length,
      dismissed: transformedReports.filter(r => r.status === 'dismissed').length,
    };

    return res.status(200).json({
      success: true,
      reports: transformedReports,
      stats
    });
  } catch (error) {
    console.error('Content reports API error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});