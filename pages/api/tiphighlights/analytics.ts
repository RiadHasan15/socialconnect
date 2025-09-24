import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../helpers/tipHighlightsService';
import { withAuth } from '../../../helpers/apiAuth';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });
  }

  try {
    const result = await TipHighlightsService.getHighlightAnalytics(user.id);

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error in GET /api/tiphighlights/analytics:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});
