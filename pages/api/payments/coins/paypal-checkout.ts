import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../../helpers/supabaseServer';
import { createPayPalOrder } from '../../../../helpers/payments/paypal';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { pack_id, user_id, return_url, cancel_url, coins, amount_minor, currency } = req.body as {
      pack_id?: string;
      user_id: string;
      return_url?: string;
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

    const value = (pack.amount_minor / 100).toFixed(2);
    const order = await createPayPalOrder({
      value,
      currency: pack.currency,
      customId: JSON.stringify({ kind: 'coins_purchase', user_id, pack_id: pack.pack_id, coins: pack.coins }),
      returnUrl: return_url,
      cancelUrl: cancel_url,
    });

    const approval = Array.isArray(order.links) ? order.links.find((l: any) => l.rel === 'approve')?.href : undefined;
    return res.status(200).json({ order_id: order.id, approve_url: approval });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
}


