import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../helpers/tipHighlightsService';
import { withAuth } from '../../../helpers/apiAuth';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Highlight ID is required'
    });
  }

  if (req.method === 'GET') {
    try {
      // For now, we'll get user highlights and filter by ID
      // In a real app, you might want a specific endpoint for single highlights
      const result = await TipHighlightsService.getUserHighlights(user.id, true);
      
      if (!result.success) {
        return res.status(400).json(result);
      }

      const highlight = result.highlights.find(h => h.id === id);
      
      if (!highlight) {
        return res.status(404).json({
          success: false,
          message: 'Highlight not found'
        });
      }

      return res.status(200).json({
        success: true,
        highlight,
        message: 'Highlight retrieved successfully'
      });
    } catch (error) {
      console.error('Error in GET /api/tiphighlights/[id]:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  if (req.method === 'PUT') {
    try {
      const {
        title,
        description,
        category,
        is_pinned,
        is_private,
        is_featured,
        display_order,
        expiration_date
      } = req.body;

      const result = await TipHighlightsService.updateHighlight(id, user.id, {
        title,
        description,
        category,
        is_pinned,
        is_private,
        is_featured,
        display_order,
        expiration_date
      });

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Error in PUT /api/tiphighlights/[id]:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
      const result = await TipHighlightsService.deleteHighlight(id, user.id, token);

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Error in DELETE /api/tiphighlights/[id]:', error);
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
