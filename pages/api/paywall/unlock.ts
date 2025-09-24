import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../helpers/apiAuth';
import { PaywallService } from '../../../helpers/paywallService';

async function handler(req: NextApiRequest, res: NextApiResponse, { user }: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { contentType, contentId, tipAmount } = req.body;

  if (!contentType || !contentId || !tipAmount) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  if (tipAmount < 1) {
    return res.status(400).json({ error: 'Tip amount must be at least 1 coin' });
  }

  try {
    const result = await PaywallService.grantTipAccess(
      contentType,
      contentId,
      tipAmount
    );

    return res.status(200).json(result);
  } catch (error: any) {
    console.error('Error unlocking content:', error);
    return res.status(400).json({ 
      error: error.message || 'Failed to unlock content' 
    });
  }
}

export default withAuth(handler);
