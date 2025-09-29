import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../helpers/apiAuth';
import supabase from '../../../utils/supabase/client';

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { bannerId } = req.body;

  if (!bannerId) {
    return res.status(400).json({ error: 'Banner ID is required' });
  }

  try {
    // Call the purchase_banner RPC function
    const { data, error } = await (supabase as any)
      .rpc('purchase_banner', { banner_id: bannerId } as any);

    if (error) {
      console.error('Error purchasing banner:', error);
      return res.status(400).json({ error: error.message });
    }

    const result = data as any;

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      newBalance: result.new_balance
    });
  } catch (error) {
    console.error('Unexpected error purchasing banner:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default withAuth(handler);
