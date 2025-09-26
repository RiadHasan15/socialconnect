import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';
import { requireAdmin } from '../../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../../helpers/apiUtils';

export default withRateLimit({ windowMs: 60_000, max: 60 })(
withIPBlocking(
withCSRFProtection(
withSessionTimeout()(
withAuditLogging(
requireAdmin(
withErrorHandling(async (req: NextApiRequest, res: NextApiResponse, user) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('🔍 Admin loading users list');

    // Load recent users with all needed fields
    const { data: users, error } = await supabase
      .from('profiles')
      .select('id, username, display_name, email, coin_balance, avatar_url, plan, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('❌ Error loading users:', error);
      return res.status(500).json({ error: 'Failed to load users', details: error });
    }

    // Add status field (defaulting to ACTIVE for now)
    const usersWithStatus = (users || []).map(user => ({
      ...user,
      status: 'ACTIVE' as const,
      plan: user.plan || 'free'
    }));

    console.log('✅ Loaded users:', usersWithStatus.length);

    return res.status(200).json({
      success: true,
      users: usersWithStatus
    });

  } catch (error) {
    console.error('❌ Error in users-list:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}))))));
