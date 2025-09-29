import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';
import { requireAdmin } from '../../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../../helpers/apiUtils';

export default requireAdmin(async (req: NextApiRequest, res: NextApiResponse, user) => {
              if (req.method !== 'GET') {
                return res.status(405).json({ error: 'Method not allowed' });
              }

              try {
                console.log('🔍 Admin loading users list');

                // Load recent users with all needed fields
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
                    created_at,
                    updated_at,
                    is_verified,
                    is_banned,
                    last_active_at
                  `)
                  .order('created_at', { ascending: false })
                  .limit(100);

                if (error) throw error;

                // Add status information
                const usersWithStatus = users?.map(user => ({
                  ...user,
                  status: user.is_banned ? 'banned' : user.is_verified ? 'verified' : 'active',
                  last_seen: user.last_active_at ? new Date(user.last_active_at).toLocaleDateString() : 'Never'
                })) || [];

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
});