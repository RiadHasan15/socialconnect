import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth, AuthenticatedUser } from '../../../helpers/apiAuth';
import { SimpleAnalyticsService } from '../../../helpers/simpleAnalyticsService';

async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  const { method } = req;

  if (method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${method} not allowed` });
  }

  try {
    // Get analytics for the current user (must be creator)
    const analytics = await SimpleAnalyticsService.getCreatorAnalytics(user.id);

    return res.status(200).json({
      success: true,
      data: analytics
    });

  } catch (error: any) {
    console.error('Analytics error:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch analytics',
      message: error.message 
    });
  }
}

export default withAuth(handler);