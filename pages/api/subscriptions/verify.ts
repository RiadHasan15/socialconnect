import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { session_id } = req.body as { session_id: string };

    if (!session_id) {
      return res.status(400).json({ error: 'session_id is required' });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
    if (!stripeSecretKey) {
      return res.status(500).json({ error: 'Stripe not configured' });
    }

    const stripe = new Stripe(stripeSecretKey, { apiVersion: '2022-11-15' });

    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (!session || session.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Invalid or unpaid session' });
    }

    const metadata = session.metadata;
    if (!metadata || metadata.kind !== 'creator_subscription') {
      return res.status(400).json({ error: 'Invalid subscription session' });
    }

    const { user_id, creator_id, creator_username, monthly_price } = metadata;

    if (!supabaseServer) {
      return res.status(500).json({ error: 'Server not configured' });
    }

    // Check if subscription already exists
    const { data: existingSubscription } = await supabaseServer
      .from('subscriptions')
      .select('id')
      .eq('subscriber_id', user_id)
      .eq('creator_id', creator_id)
      .eq('status', 'active')
      .maybeSingle();

    if (!existingSubscription) {
      // Create the subscription record
      const { error: subscriptionError } = await supabaseServer
        .from('subscriptions')
        .insert({
          subscriber_id: user_id,
          creator_id: creator_id,
          price: parseFloat(monthly_price),
          status: 'active',
          billing_cycle: 'monthly',
          stripe_subscription_id: session.subscription,
          created_at: new Date().toISOString(),
        });

      if (subscriptionError) {
        console.error('Error creating subscription:', subscriptionError);
        return res.status(500).json({ error: 'Failed to create subscription record' });
      }
    }

    // Calculate next billing date (approximately 30 days from now)
    const nextBillingDate = new Date();
    nextBillingDate.setDate(nextBillingDate.getDate() + 30);

    return res.status(200).json({
      success: true,
      creator_username,
      monthly_price: parseFloat(monthly_price).toFixed(2),
      next_billing_date: nextBillingDate.toLocaleDateString('en-GB'),
      subscription_id: session.subscription,
    });

  } catch (err) {
    console.error('Subscription verification error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}
