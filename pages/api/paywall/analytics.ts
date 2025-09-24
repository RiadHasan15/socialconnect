import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../helpers/apiAuth';
import { PaywallService } from '../../../helpers/paywallService';

async function handler(req: NextApiRequest, res: NextApiResponse, { user }: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const analytics = await PaywallService.getCreatorAnalytics(user.id);
    return res.status(200).json({ analytics });
  } catch (error) {
    console.error('Error fetching paywall analytics:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default withAuth(handler);
