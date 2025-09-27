import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { withAuth, AuthenticatedUser } from '../../../../helpers/apiAuth';

async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { price_id, success_url, cancel_url } = req.body as {
      price_id: string;
      success_url?: string;
      cancel_url?: string;
    };

    if (!price_id) return res.status(400).json({ error: 'price_id is required' });

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
    if (!stripeSecretKey) return res.status(500).json({ error: 'Stripe not configured' });
    const stripe = new Stripe(stripeSecretKey, { apiVersion: '2022-11-15' });

    const proto = (req.headers['x-forwarded-proto'] as string) || 'http';
    const host = req.headers.host;
    const success = success_url || `${proto}://${host}/payments/success`;
    const cancel = cancel_url || `${proto}://${host}/payments/cancel`;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      success_url: success,
      cancel_url: cancel,
      line_items: [{ price: price_id, quantity: 1 }],
      metadata: {
        kind: 'subscription_purchase',
        user_id: user.id,
      },
      subscription_data: {
        metadata: {
          kind: 'subscription_purchase',
          user_id: user.id,
        },
      },
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}

export default withAuth(handler);


