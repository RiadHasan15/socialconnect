import type { NextApiRequest, NextApiResponse } from 'next';
import { authenticateUser } from '../../../helpers/apiAuth';
import { supabaseAdmin } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateUser(req);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Only allow this in development
    if (process.env.NODE_ENV !== 'development') {
      return res.status(403).json({
        success: false,
        message: 'This endpoint is only available in development mode'
      });
    }

    // Grant admin access to the current user
    const { error } = await supabaseAdmin
      .from('profiles')
      .update({ is_admin: true })
      .eq('id', user.id);

    if (error) {
      console.error('Error granting admin access:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to grant admin access',
        error: error.message
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Admin access granted successfully',
      user: {
        id: user.id,
        email: user.email,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Grant admin access error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}