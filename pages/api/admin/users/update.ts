import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { user_id, updates } = req.body || {};

    if (!user_id || typeof user_id !== 'string') {
      res.status(400).json({ error: 'user_id is required' });
      return;
    }

    if (!updates || typeof updates !== 'object') {
      res.status(400).json({ error: 'updates object is required' });
      return;
    }

    // Only allow specific fields to be updated via admin API
    const allowed: any = {};
    const allowedKeys = [
      'display_name',
      'email',
      'plan',
      'is_creator',
      'is_admin',
      'creator_mode_status',
      'monthly_subscription_price',
      'coin_balance',
      'avatar_url',
      'banner_url'
    ];
    for (const key of allowedKeys) {
      if (key in updates) allowed[key] = updates[key];
    }

    if (Object.keys(allowed).length === 0) {
      res.status(400).json({ error: 'No allowed fields provided in updates' });
      return;
    }

    const { error } = await supabaseAdmin
      .from('profiles')
      .update(allowed)
      .eq('id', user_id);

    if (error) {
      // Log and return detailed error for admin UI
      console.error('Admin update failed:', error);
      res.status(500).json({ success: false, message: error.message });
      return;
    }

    res.status(200).json({ success: true });
  } catch (err: any) {
    console.error('Admin update API error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Internal server error' });
  }
}


