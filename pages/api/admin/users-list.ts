import { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer as supabase } from '../../../helpers/supabaseServer';
import { requireAdmin } from '../../../helpers/apiAuth';
import { withErrorHandling, withRateLimit, withAuditLogging, withIPBlocking, withCSRFProtection, withSessionTimeout } from '../../../helpers/apiUtils';

export default async (req: NextApiRequest, res: NextApiResponse) => {
              if (req.method !== 'GET') {
                return res.status(405).json({ error: 'Method not allowed' });
              }

              try {
                console.log('🔍 Admin loading users list');

                // Load recent users with all needed fields
                const { data: users, error, status, statusText } = await supabase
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
                  .order('created_at', { ascending: false })
                  .limit(100);

                if (error) {
                  console.error('❌ Supabase error:', error);
                  console.error('❌ Supabase status:', status, statusText);
                  return res.status(500).json({
                    error: 'Supabase error',
                    details: error,
                    status,
                    statusText
                  });
                }

                // Add status information
                const usersWithStatus = users?.map(user => ({
                  ...user,
                  status: 'active',
                  last_seen: user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'Never'
                })) || [];

                return res.status(200).json({
                  success: true,
                  users: usersWithStatus
                });

              } catch (error) {
                console.error('❌ Error in users-list (outer catch):', error);
                return res.status(500).json({ 
                  error: 'Internal server error', 
                  details: error instanceof Error ? error.message : error 
                });
              }
};