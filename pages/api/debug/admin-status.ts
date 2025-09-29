import type { NextApiRequest, NextApiResponse } from 'next';
import { authenticateUser } from '../../../helpers/apiAuth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateUser(req);
    
    if (!user) {
      return res.status(401).json({
        authenticated: false,
        message: 'Not authenticated'
      });
    }

    // Check 2FA status
    let has2FA = false;
    let twoFAError = null;
    
    try {
      const { TwoFactorService } = await import('../../../helpers/twoFactorService');
      has2FA = await TwoFactorService.is2FAEnabled(user.id);
    } catch (error) {
      twoFAError = error.message;
    }

    return res.status(200).json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        plan: user.plan,
        isAdmin: user.isAdmin
      },
      twoFA: {
        enabled: has2FA,
        error: twoFAError
      },
      adminAccess: {
        hasAdminFlag: user.isAdmin,
        has2FA: has2FA,
        canAccessAdmin: user.isAdmin && has2FA
      }
    });
  } catch (error) {
    console.error('Admin status check error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}