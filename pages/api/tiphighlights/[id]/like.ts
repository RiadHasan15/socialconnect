import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../../helpers/apiAuth';
import { TipHighlightsService } from '../../../../helpers/tipHighlightsService';

export default withAuth(async (req: NextApiRequest, res: NextApiResponse, user: any) => {
  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ success: false, message: 'Highlight ID required' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const result = await TipHighlightsService.toggleLikeHighlight(id, user.id);
    return res.status(result.success ? 200 : 400).json(result);
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});


