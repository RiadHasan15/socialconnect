import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../../helpers/tipHighlightsService';
import { withAuth } from '../../../../helpers/apiAuth';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Category ID is required'
    });
  }

  if (req.method === 'DELETE') {
    try {
      const result = await TipHighlightsService.deleteCategory(id, user.id);

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Error in DELETE /api/tiphighlights/categories/[id]:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  return res.status(405).json({
    success: false,
    message: 'Method not allowed'
  });
});
