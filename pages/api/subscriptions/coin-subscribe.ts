import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { user_id, creator_id } = req.body as { user_id: string; creator_id: string };
    if (!user_id || !creator_id) {
      return res.status(400).json({ error: 'user_id and creator_id are required' });
    }
    if (!supabaseServer) {
      return res.status(500).json({ error: 'Server not configured' });
    }

    // Get creator's subscription price
    const { data: creator, error: creatorError } = await supabaseServer
      .from('profiles')
      .select('id, username, display_name, monthly_subscription_price')
      .eq('id', creator_id)
      .single();
    if (creatorError || !creator) {
      return res.status(404).json({ error: 'Creator not found' });
    }
    const price = parseFloat(creator.monthly_subscription_price);
    if (!price || price <= 0) {
      return res.status(400).json({ error: 'Creator does not offer subscriptions' });
    }

    // Get user's coin balance
    const { data: user, error: userError } = await supabaseServer
      .from('profiles')
      .select('id, coin_balance')
      .eq('id', user_id)
      .single();
    if (userError || !user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if ((user.coin_balance || 0) < price) {
      return res.status(400).json({ error: 'Insufficient coins' });
    }

    // Check if already subscribed
    const { data: existingSubscription } = await supabaseServer
      .from('subscriptions')
      .select('id')
      .eq('subscriber_id', user_id)
      .eq('creator_id', creator_id)
      .eq('status', 'active')
      .maybeSingle();
    if (existingSubscription) {
      return res.status(400).json({ error: 'Already subscribed' });
    }

    // Deduct coins
    const { error: updateError } = await supabaseServer
      .from('profiles')
      .update({ coin_balance: (user.coin_balance || 0) - price })
      .eq('id', user_id);
    if (updateError) {
      return res.status(500).json({ error: 'Failed to deduct coins' });
    }

    // Create subscription record
    const { error: subscriptionError } = await supabaseServer
      .from('subscriptions')
      .insert({
        subscriber_id: user_id,
        creator_id: creator_id,
        price: price,
        status: 'active',
        billing_cycle: 'monthly',
        created_at: new Date().toISOString(),
      });
    if (subscriptionError) {
      return res.status(500).json({ error: 'Failed to create subscription record' });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Coin subscription error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
