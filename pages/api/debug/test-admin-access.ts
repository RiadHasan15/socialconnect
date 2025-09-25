import { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../helpers/apiAuth';

export default requireAdmin(async (req: NextApiRequest, res: NextApiResponse, user) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  return res.status(200).json({
    success: true,
    message: 'Admin access confirmed',
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      isAdmin: user.isAdmin
    }
  });
});
