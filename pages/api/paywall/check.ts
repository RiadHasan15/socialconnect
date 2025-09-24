import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../helpers/apiAuth';
import { PaywallService } from '../../../helpers/paywallService';

async function handler(req: NextApiRequest, res: NextApiResponse, { user }: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { contentType, contentId, contents } = req.body;

  try {
    if (contents && Array.isArray(contents)) {
      // Batch check multiple contents
      const results = await PaywallService.getContentAccessStatus(contents, user?.id);
      return res.status(200).json({ results });
    } else if (contentType && contentId) {
      // Single content check
      const result = await PaywallService.checkContentAccess(contentType, contentId, user?.id);
      return res.status(200).json({ result });
    } else {
      return res.status(400).json({ error: 'Missing required parameters' });
    }
  } catch (error) {
    console.error('Error checking paywall access:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default withAuth(handler, { requireAuth: false });
