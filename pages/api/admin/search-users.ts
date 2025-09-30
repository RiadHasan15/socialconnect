import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';
import { requireAdmin } from '../../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withValidation, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../../helpers/apiUtils';
import { z } from 'zod';

const schema = z.object({ query: z.string().min(2) });

export default async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Validate request body
    const validation = schema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: 'Invalid request body' });
    }
    
    const { query } = validation.data;

    console.log('🔍 Admin searching for users:', query);

    // Search users by username or email
    const { data: users, error } = await supabase
      .from('profiles')
      .select(`
        id,
        username,
        display_name,
        email,
        avatar_url,
        plan,
        coin_balance,
        ruby_balance,
        created_at,
        updated_at
      `)
      .or(`username.ilike.%${query}%,email.ilike.%${query}%,display_name.ilike.%${query}%`)
      .limit(10)
      .order('username');

    if (error) {
      console.error('❌ Error searching users:', error);
      return res.status(500).json({ error: 'Failed to search users', details: error });
    }

    // Add status information (same as users-list)
    const usersWithStatus = users?.map(user => ({
      ...user,
      status: 'active',
      last_seen: user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'Never'
    })) || [];

    console.log('✅ Found users:', usersWithStatus.length);

    return res.status(200).json({
      success: true,
      users: usersWithStatus
    });

  } catch (error) {
    console.error('❌ Error in search-users:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};
