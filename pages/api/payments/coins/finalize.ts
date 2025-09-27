import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { supabaseServer } from '../../../../helpers/supabaseServer';
import { insertLedgerEntry, creditWallet } from '../../../../helpers/payments/ledger';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // Safety: allow only in non-production
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Finalize is disabled in production. Use webhooks.' });
  }

  if (!supabaseServer) return res.status(500).json({ error: 'Server not configured' });

  const { provider, payment_intent_id } = req.body as {
    provider: 'stripe';
    payment_intent_id: string;
  };

  if (!provider || provider !== 'stripe' || !payment_intent_id) {
    return res.status(400).json({ error: 'provider=stripe and payment_intent_id are required' });
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
  if (!stripeSecretKey) return res.status(500).json({ error: 'Stripe not configured' });

  const stripe = new Stripe(stripeSecretKey, { apiVersion: '2022-11-15' });
  const pi = await stripe.paymentIntents.retrieve(payment_intent_id);

  if (pi.status !== 'succeeded') {
    return res.status(400).json({ error: `PaymentIntent not succeeded (status=${pi.status})` });
  }

  const amountMinor = pi.amount_received ?? pi.amount ?? 0;
  const currency = (pi.currency || 'gbp').toUpperCase();
  const externalId = pi.id;
  const meta = (pi.metadata || {}) as Record<string, string>;

  // Idempotency: if we already recorded this PI, skip
  const { data: existing, error: existErr } = await supabaseServer
    .from('ledger_entries')
    .select('id')
    .eq('external_id', externalId)
    .eq('source', 'stripe')
    .limit(1);
  if (existErr) return res.status(500).json({ error: existErr.message });
  if (existing && existing.length > 0) {
    return res.status(200).json({ success: true, message: 'Already finalized' });
  }

  // Record payment_in
  await insertLedgerEntry({
    type: 'payment_in',
    source: 'stripe',
    external_id: externalId,
    amountMinor,
    currency,
    user_id: meta.user_id || undefined,
    metadata: { ...meta, finalize: true },
  });

  // Credit coins if this was a coin purchase
  if (meta.kind === 'coins_purchase' && meta.user_id && meta.coins) {
    await creditWallet(meta.user_id, parseInt(meta.coins, 10));
    await insertLedgerEntry({
      type: 'coin_credit',
      source: 'system',
      external_id: externalId,
      amountMinor: 0,
      currency,
      user_id: meta.user_id,
      metadata: { reason: 'coins_credit_after_payment_finalize', coins: meta.coins },
    });
  }

  return res.status(200).json({ success: true });
}


