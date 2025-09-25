import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../helpers/apiAuth';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!supabaseServer) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const {
    user_id,
    creator_id,
    source,
    type,
    currency,
    start,
    end,
    limit = '50',
    page = '1',
  } = req.query as Record<string, string>;

  const take = Math.min(parseInt(limit || '50', 10), 200);
  const pageNum = Math.max(parseInt(page || '1', 10), 1);
  const from = (pageNum - 1) * take;
  const to = from + take - 1;

  let q = supabaseServer
    .from('ledger_entries')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (user_id) q = q.eq('user_id', user_id);
  if (creator_id) q = q.eq('creator_id', creator_id);
  if (source) q = q.eq('source', source);
  if (type) q = q.eq('type', type);
  if (currency) q = q.eq('currency', currency);
  if (start) q = q.gte('created_at', start);
  if (end) q = q.lte('created_at', end);

  const { data, error, count } = await q.range(from, to);
  if (error) return res.status(400).json({ error: error.message });

  // Get unique user IDs and creator IDs from the results
  const userIds = [...new Set((data || []).map(item => item.user_id).filter(Boolean))];
  const creatorIds = [...new Set((data || []).map(item => item.creator_id).filter(Boolean))];
  const allIds = [...new Set([...userIds, ...creatorIds])];

  // Fetch usernames for all unique IDs
  let usernames: Record<string, { username: string; display_name: string }> = {};
  if (allIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabaseServer
      .from('profiles')
      .select('id, username, display_name')
      .in('id', allIds);

    if (!profilesError && profiles) {
      usernames = profiles.reduce((acc, profile) => {
        acc[profile.id] = {
          username: profile.username,
          display_name: profile.display_name
        };
        return acc;
      }, {} as Record<string, { username: string; display_name: string }>);
    }
  }

  // Enhance ledger entries with username data
  const enhancedData = (data || []).map(item => ({
    ...item,
    user_profile: item.user_id ? usernames[item.user_id] || null : null,
    creator_profile: item.creator_id ? usernames[item.creator_id] || null : null,
  }));

  return res.status(200).json({
    page: pageNum,
    limit: take,
    total: count ?? 0,
    items: enhancedData,
  });
});


