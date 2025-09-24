import { NextApiRequest, NextApiResponse } from 'next';
import { TipHighlightsService } from '../../../helpers/tipHighlightsService';
import { withAuth } from '../../../helpers/apiAuth';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  if (req.method === 'GET') {
    try {
      const { userId, includePrivate } = req.query;

      if (!userId) {
        return res.status(400).json({
          success: false,
          message: 'User ID is required'
        });
      }

      const result = await TipHighlightsService.getUserHighlights(
        userId as string,
        includePrivate === 'true'
      );

      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      console.error('Error in GET /api/tiphighlights:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  if (req.method === 'POST') {
    try {
      const {
        title,
        description,
        video_url,
        thumbnail_url,
        duration,
        file_size,
        video_format,
        aspect_ratio,
        resolution,
        file_name,
        original_source,
        source_platform,
        category,
        is_private,
        expiration_date
      } = req.body;

      if (!title || !video_url) {
        return res.status(400).json({
          success: false,
          message: 'Title and video URL are required'
        });
      }

      const result = await TipHighlightsService.createHighlight(user.id, {
        title,
        description,
        video_url,
        thumbnail_url,
        duration,
        file_size,
        video_format,
        aspect_ratio,
        resolution,
        file_name,
        original_source,
        source_platform,
        category,
        is_private,
        expiration_date
      });

      return res.status(result.success ? 201 : 400).json(result);
    } catch (error) {
      console.error('Error in POST /api/tiphighlights:', error);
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
