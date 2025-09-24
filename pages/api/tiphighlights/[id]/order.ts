import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../../helpers/tipHighlightsService';
import { withAuth } from '../../../../helpers/apiAuth';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  if (req.method !== 'PUT') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });
  }

  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Highlight ID is required'
    });
  }

  const { newOrder } = req.body;

  if (typeof newOrder !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'New order must be a number'
    });
  }

  try {
    const result = await TipHighlightsService.updateDisplayOrder(id, user.id, newOrder);

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error in PUT /api/tiphighlights/[id]/order:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});
