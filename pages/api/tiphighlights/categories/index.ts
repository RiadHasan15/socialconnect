import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../../helpers/tipHighlightsService';
import { withAuth } from '../../../../helpers/apiAuth';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  if (req.method === 'GET') {
    try {
      const result = await TipHighlightsService.getCategories(user.id);

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Error in GET /api/tiphighlights/categories:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  if (req.method === 'POST') {
    try {
      const { name, description } = req.body;

      if (!name) {
        return res.status(400).json({
          success: false,
          message: 'Category name is required'
        });
      }

      const result = await TipHighlightsService.createCategory(user.id, name, description);

      return res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
      console.error('Error in POST /api/tiphighlights/categories:', error);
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
