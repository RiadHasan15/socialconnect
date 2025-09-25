import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { pack_id, user_id, success_url, cancel_url, coins, amount_minor, currency } = req.body as {
      pack_id?: string;
      user_id: string;
      success_url?: string;
      cancel_url?: string;
      coins?: number;
      amount_minor?: number;
      currency?: string;
    };
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });

    if (!supabaseServer) return res.status(500).json({ error: 'Server not configured' });
    let pack: any = null;
    if (pack_id) {
      const { data: packRow, error: packErr } = await supabaseServer
        .from('coin_packs')
        .select('pack_id,label,coins,amount_minor,currency,is_active')
        .eq('pack_id', pack_id)
        .eq('is_active', true)
        .single();
      if (packErr || !packRow) return res.status(400).json({ error: 'Invalid or inactive pack_id' });
      pack = packRow;
    } else {
      if (!coins || !amount_minor) return res.status(400).json({ error: 'coins and amount_minor are required when pack_id is not provided' });
      pack = { pack_id: 'custom', label: `${coins} Coins`, coins, amount_minor, currency: currency || 'GBP' };
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
    if (!stripeSecretKey) return res.status(500).json({ error: 'Stripe not configured' });
    const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' });

    const origin = success_url || `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}/payments/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancel = cancel_url || `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}/payments/cancel`;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      success_url: origin,
      cancel_url: cancel,
      line_items: [
        {
          price_data: {
            currency: (pack.currency || 'GBP').toLowerCase(),
            product_data: { name: `Coins: ${pack.label}` },
            unit_amount: pack.amount_minor,
          },
          quantity: 1,
        },
      ],
      payment_intent_data: {
        metadata: {
          kind: 'coins_purchase',
          user_id,
          pack_id: pack.pack_id,
          coins: String(pack.coins),
        },
      },
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}


