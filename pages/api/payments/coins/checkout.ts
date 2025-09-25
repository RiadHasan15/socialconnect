import type { NextApiRequest, NextApiResponse } from 'next';
import { createPaymentIntent } from '../../../../helpers/payments/stripe';
import { createPayPalOrder } from '../../../../helpers/payments/paypal';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { provider, pack_id, user_id } = req.body as { provider: 'stripe' | 'paypal'; pack_id: string; user_id?: string };
    if (!provider || !pack_id) {
      return res.status(400).json({ error: 'provider and pack_id are required' });
    }

    // Lookup coin pack from DB
    if (!supabaseServer) return res.status(500).json({ error: 'Server not configured' });
    const { data: pack, error: packErr } = await supabaseServer
      .from('coin_packs')
      .select('pack_id, coins, amount_minor, currency, is_active')
      .eq('pack_id', pack_id)
      .eq('is_active', true)
      .single();
    if (packErr || !pack) return res.status(400).json({ error: 'Invalid or inactive pack_id' });

    if (provider === 'stripe') {
      const intent = await createPaymentIntent({
        amountInMinor: pack.amount_minor,
        currency: (pack.currency || 'GBP').toLowerCase(),
        metadata: {
          kind: 'coins_purchase',
          pack_id,
          coins: String(pack.coins),
          ...(user_id ? { user_id } : {}),
        },
      });

      return res.status(200).json({
        provider,
        pack_id,
        client_secret: intent.client_secret,
        amount: pack.amount_minor,
        currency: pack.currency,
      });
    }

    if (provider === 'paypal') {
      // Convert minor units to decimal string
      const value = (pack.amount_minor / 100).toFixed(2);
      const order = await createPayPalOrder({
        value,
        currency: pack.currency,
        customId: JSON.stringify({ kind: 'coins_purchase', pack_id, coins: pack.coins }),
      });

      const approval = Array.isArray(order.links)
        ? order.links.find((l: any) => l.rel === 'approve')?.href
        : undefined;

      return res.status(200).json({
        provider,
        pack_id,
        order_id: order.id,
        approve_url: approval,
        amount: pack.amount_minor,
        currency: pack.currency,
      });
    }

    return res.status(400).json({ error: 'Unsupported provider' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}


