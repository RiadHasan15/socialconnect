import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { user_id, creator_id, success_url, cancel_url } = req.body as {
      user_id: string;
      creator_id: string;
      success_url?: string;
      cancel_url?: string;
    };

    if (!user_id || !creator_id) {
      return res.status(400).json({ error: 'user_id and creator_id are required' });
    }

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Server not configured' });
    }

    // Get creator's subscription pricing
    const { data: creator, error: creatorError } = await supabaseServer
      .from('profiles')
      .select('id, username, display_name, monthly_subscription_price')
      .eq('id', creator_id)
      .single();

    if (creatorError || !creator) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    if (!creator.monthly_subscription_price || creator.monthly_subscription_price <= 0) {
      return res.status(400).json({ error: 'Creator does not offer subscriptions' });
    }

    // Check if user is already subscribed
    const { data: existingSubscription } = await supabaseServer
      .from('subscriptions')
      .select('id')
      .eq('subscriber_id', user_id)
      .eq('creator_id', creator_id)
      .eq('status', 'active')
      .maybeSingle();

    if (existingSubscription) {
      return res.status(400).json({ error: 'You are already subscribed to this creator' });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
    if (!stripeSecretKey) {
      return res.status(500).json({ error: 'Stripe not configured' });
    }

    const stripe = new Stripe(stripeSecretKey, { apiVersion: '2022-11-15' });

    const proto = (req.headers['x-forwarded-proto'] as string) || 'http';
    const host = req.headers.host;
    const success = success_url || `${proto}://${host}/payments/subscription-success`;
    const cancel = cancel_url || `${proto}://${host}/profile/${creator.username}`;

    // Convert price to pence for Stripe
    const amountInPence = Math.round(creator.monthly_subscription_price * 100);

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      success_url: success + '?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: cancel,
      line_items: [{
        price_data: {
          currency: 'gbp',
          product_data: {
            name: `Subscription to @${creator.username}`,
            description: `Monthly subscription to ${creator.display_name || creator.username}`,
          },
          unit_amount: amountInPence,
          recurring: {
            interval: 'month',
          },
        },
        quantity: 1,
      }],
      metadata: {
        kind: 'creator_subscription',
        user_id,
        creator_id,
        creator_username: creator.username,
        monthly_price: creator.monthly_subscription_price.toString(),
      },
      subscription_data: {
        metadata: {
          kind: 'creator_subscription',
          user_id,
          creator_id,
          creator_username: creator.username,
          monthly_price: creator.monthly_subscription_price.toString(),
        },
      },
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Creator subscription checkout error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
