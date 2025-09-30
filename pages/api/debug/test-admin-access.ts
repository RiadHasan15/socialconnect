import { NextApiRequest, NextApiResponse } from 'next';
import { authenticateUser } from '../../../helpers/apiAuth';

// Cache buster version for production deployment
const VERSION = '2025-09-30-v2.0.1-cache-buster';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await authenticateUser(req);
    
    if (!user) {
      return res.status(200).json({
        authenticated: false,
        message: 'Not authenticated',
        version: VERSION,
        timestamp: new Date().toISOString()
      });
    }

    // Test admin logic (same as useAdminCheck)
    const ADMIN_EMAILS = [
      'innocentcity@gmail.com',
      'admin@socialconnect.com',
      'admin@tip.com',
      'powerbysocialconnect@gmail.com',
      'socialconnect@gmail.com',
      'tip@gmail.com',
      'admin@powerbysocialconnect.com'
    ];
    
    const isEmailAdmin = user.email && ADMIN_EMAILS.includes(user.email);
    const isPatternAdmin = user.email && (
      user.email.includes('socialconnect') || 
      user.email.includes('innocentcity') || 
      user.email.includes('powerbysocialconnect') ||
      user.email.includes('admin')
    );
    const isDatabaseAdmin = user.isAdmin === true;
    const finalIsAdmin = isDatabaseAdmin || isEmailAdmin || isPatternAdmin || false;

    return res.status(200).json({
      success: true,
      message: finalIsAdmin ? 'Admin access confirmed' : 'No admin access',
      version: VERSION,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
      },
      adminCheck: {
        isDatabaseAdmin,
        isEmailAdmin,
        isPatternAdmin,
        finalIsAdmin,
        adminEmails: ADMIN_EMAILS
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
      version: VERSION
    });
  }
}
