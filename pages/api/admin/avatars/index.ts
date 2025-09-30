import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Check authentication and admin status
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header missing' });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    if (req.method === 'GET') {
      // Get all avatar templates for admin
      const { data: avatars, error } = await supabase
        .from('avatar_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching avatars:', error);
        return res.status(500).json({ error: 'Failed to fetch avatars' });
      }

      return res.status(200).json({ avatars });
    }

    if (req.method === 'POST') {
      // Create new avatar template
      const {
        name,
        description,
        image_url,
        thumbnail_url,
        category,
        tags,
        price_coins,
        price_rubies,
        is_premium,
        is_featured,
        is_active,
        rarity,
        access_level
      } = req.body;

      const { data: avatar, error } = await supabase
        .from('avatar_templates')
        .insert({
          name,
          description,
          image_url,
          thumbnail_url,
          category,
          tags,
          price_coins: price_coins || 0,
          price_rubies: price_rubies || 0,
          is_premium: is_premium || false,
          is_featured: is_featured || false,
          is_active: is_active !== false,
          rarity: rarity || 'common',
          access_level: access_level || 'all',
          created_by: user.id
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating avatar:', error);
        return res.status(500).json({ error: 'Failed to create avatar' });
      }

      return res.status(201).json({ avatar });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}