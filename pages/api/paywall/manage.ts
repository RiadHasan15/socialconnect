import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../helpers/apiAuth';
import { PaywallService } from '../../../helpers/paywallService';

async function handler(req: NextApiRequest, res: NextApiResponse, { user }: any) {
  switch (req.method) {
    case 'GET':
      return handleGet(req, res, user);
    case 'POST':
      return handlePost(req, res, user);
    case 'PUT':
      return handlePut(req, res, user);
    case 'DELETE':
      return handleDelete(req, res, user);
    default:
      return res.status(405).json({ error: 'Method not allowed' });
  }
}

async function handleGet(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    const paywalls = await PaywallService.getCreatorPaywalls(user.id);
    return res.status(200).json({ paywalls });
  } catch (error) {
    console.error('Error fetching paywalls:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handlePost(req: NextApiRequest, res: NextApiResponse, user: any) {
  const {
    content_type,
    content_id,
    unlock_type = 'subscription',
    tip_amount = 10,
    is_active = true
  } = req.body;

  if (!content_type || !content_id) {
    return res.status(400).json({ error: 'Content type and ID are required' });
  }

  try {
    const paywall = await PaywallService.createPaywall({
      content_type,
      content_id,
      creator_id: user.id,
      access_type: unlock_type,
      minimum_tip_amount: unlock_type === 'tip' || unlock_type === 'both' ? tip_amount : 0,
      subscription_required: unlock_type === 'subscription' || unlock_type === 'both',
      title: `${content_type} ${content_id}`,
      description: `Protected ${content_type}`,
      preview_enabled: true,
      is_active
    });

    return res.status(201).json({ paywall });
  } catch (error: any) {
    console.error('Error creating paywall:', error);
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ error: 'Paywall already exists for this content' });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handlePut(req: NextApiRequest, res: NextApiResponse, user: any) {
  const { 
    paywall_id,
    content_type,
    content_id,
    unlock_type,
    tip_amount,
    is_active
  } = req.body;

  if (!paywall_id) {
    return res.status(400).json({ error: 'Paywall ID is required' });
  }

  try {
    // Verify ownership
    const paywalls = await PaywallService.getCreatorPaywalls(user.id);
    const ownedPaywall = paywalls.find(p => p.id === paywall_id);
    
    if (!ownedPaywall) {
      return res.status(404).json({ error: 'Paywall not found or not owned by user' });
    }

    const updates = {
      content_type,
      content_id,
      access_type: unlock_type,
      minimum_tip_amount: unlock_type === 'tip' || unlock_type === 'both' ? tip_amount : 0,
      subscription_required: unlock_type === 'subscription' || unlock_type === 'both',
      is_active
    };

    const paywall = await PaywallService.updatePaywall(paywall_id, updates);
    return res.status(200).json({ paywall });
  } catch (error) {
    console.error('Error updating paywall:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handleDelete(req: NextApiRequest, res: NextApiResponse, user: any) {
  const { paywall_id } = req.body;

  if (!paywall_id) {
    return res.status(400).json({ error: 'Paywall ID is required' });
  }

  try {
    // Verify ownership
    const paywalls = await PaywallService.getCreatorPaywalls(user.id);
    const ownedPaywall = paywalls.find(p => p.id === paywall_id);
    
    if (!ownedPaywall) {
      return res.status(404).json({ error: 'Paywall not found or not owned by user' });
    }

    await PaywallService.deletePaywall(paywall_id);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting paywall:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default withAuth(handler);
