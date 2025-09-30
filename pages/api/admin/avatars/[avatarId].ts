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

    const { avatarId } = req.query;

    if (!avatarId || typeof avatarId !== 'string') {
      return res.status(400).json({ error: 'Invalid avatar ID' });
    }

    if (req.method === 'PUT') {
      // Update avatar template
      const updateData = req.body;

      const { data: avatar, error } = await supabase
        .from('avatar_templates')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', avatarId)
        .select()
        .single();

      if (error) {
        console.error('Error updating avatar:', error);
        return res.status(500).json({ error: 'Failed to update avatar' });
      }

      return res.status(200).json({ avatar });
    }

    if (req.method === 'DELETE') {
      // Delete avatar template
      const { error } = await supabase
        .from('avatar_templates')
        .delete()
        .eq('id', avatarId);

      if (error) {
        console.error('Error deleting avatar:', error);
        return res.status(500).json({ error: 'Failed to delete avatar' });
      }

      return res.status(200).json({ message: 'Avatar deleted successfully' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}