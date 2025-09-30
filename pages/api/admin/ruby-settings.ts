import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  // Get user from auth header and check admin status
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  try {
    switch (method) {
      case 'GET':
        return await handleGet(req, res);
      case 'PUT':
        return await handlePut(req, res);
      default:
        res.setHeader('Allow', ['GET', 'PUT']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Admin Ruby settings API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/admin/ruby-settings - Get Ruby economy settings
async function handleGet(req: NextApiRequest, res: NextApiResponse) {
  const { data: settings, error } = await supabase
    .from('ruby_settings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  // Return default settings if none exist
  const defaultSettings = {
    conversion_rate: 100, // 100 Rubies = 1 coin
    daily_login_rubies: 10,
    referral_signup_rubies: 50,
    referral_completion_rubies: 100,
    min_conversion_amount: 100,
    is_active: true
  };

  return res.json({ settings: settings || defaultSettings });
}

// PUT /api/admin/ruby-settings - Update Ruby economy settings
async function handlePut(req: NextApiRequest, res: NextApiResponse) {
  const {
    conversion_rate,
    daily_login_rubies,
    referral_signup_rubies,
    referral_completion_rubies,
    min_conversion_amount,
    is_active
  } = req.body;

  // Validate required fields
  if (
    typeof conversion_rate !== 'number' ||
    typeof daily_login_rubies !== 'number' ||
    typeof referral_signup_rubies !== 'number' ||
    typeof referral_completion_rubies !== 'number'
  ) {
    return res.status(400).json({ 
      error: 'All Ruby amounts must be valid numbers' 
    });
  }

  // Check if settings exist
  const { data: existingSettings } = await supabase
    .from('ruby_settings')
    .select('id')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let result;
  if (existingSettings) {
    // Update existing settings
    const { data, error } = await supabase
      .from('ruby_settings')
      .update({
        conversion_rate,
        daily_login_rubies,
        referral_signup_rubies,
        referral_completion_rubies,
        min_conversion_amount: min_conversion_amount || 100,
        is_active: is_active !== undefined ? is_active : true
      })
      .eq('id', existingSettings.id)
      .select()
      .single();

    result = { data, error };
  } else {
    // Create new settings
    const { data, error } = await supabase
      .from('ruby_settings')
      .insert({
        conversion_rate,
        daily_login_rubies,
        referral_signup_rubies,
        referral_completion_rubies,
        min_conversion_amount: min_conversion_amount || 100,
        is_active: is_active !== undefined ? is_active : true
      })
      .select()
      .single();

    result = { data, error };
  }

  if (result.error) {
    return res.status(400).json({ error: result.error.message });
  }

  return res.json({ settings: result.data });
}