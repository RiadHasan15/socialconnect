import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../../helpers/tipHighlightsService';

export default async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });
  }

  const { userId } = req.query;

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'User ID is required'
    });
  }

  try {
    const result = await TipHighlightsService.getPublicHighlights(userId);

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error in GET /api/tiphighlights/public/[userId]:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
