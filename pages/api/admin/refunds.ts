import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin } from '../../../helpers/apiAuth';
import { supabaseServer } from '../../../helpers/supabaseServer';
import { insertLedgerEntry } from '../../../helpers/payments/ledger';
import Stripe from 'stripe';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!supabaseServer) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const { provider, external_charge_id, amount_minor, currency = 'GBP', reason } = req.body as {
    provider: 'stripe' | 'paypal';
    external_charge_id: string; // Stripe charge/payment_intent or PayPal capture id
    amount_minor?: number; // optional partial amount in minor units
    currency?: string;
    reason?: string;
  };

  if (!provider || !external_charge_id) {
    return res.status(400).json({ error: 'provider and external_charge_id are required' });
  }

  try {
    if (provider === 'stripe') {
      const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string | undefined;
      if (!stripeSecretKey) return res.status(500).json({ error: 'Stripe not configured' });
      const stripe = new Stripe(stripeSecretKey, { apiVersion: '2022-11-15' });

      // Prefer refund by charge id; if payment_intent id provided, fetch latest charge
      let chargeId = external_charge_id;
      if (external_charge_id.startsWith('pi_')) {
        const pi = await stripe.paymentIntents.retrieve(external_charge_id, { expand: ['charges'] });
        const ch = (pi as any).charges?.data?.[0]?.id as string | undefined;
        if (!ch) {
          return res.status(400).json({ error: 'No charge found for payment intent' });
        }
        chargeId = ch;
      }

      const refund = await stripe.refunds.create({
        charge: chargeId,
        amount: typeof amount_minor === 'number' ? amount_minor : undefined,
        reason: reason as any,
      });

      const refundAmount = refund.amount ?? 0;
      await insertLedgerEntry({
        type: 'refund',
        source: 'stripe',
        external_id: refund.id,
        amountMinor: -Math.abs(refundAmount),
        currency: (refund.currency || currency).toUpperCase(),
        metadata: { chargeId, reason },
      });

      return res.status(200).json({ success: true, refund });
    }

    if (provider === 'paypal') {
      // Recording external refund: adjust ledger only; PayPal refund creation is handled in PayPal UI or separate tool
      if (typeof amount_minor !== 'number') {
        return res.status(400).json({ error: 'amount_minor required for PayPal refunds' });
      }

      await insertLedgerEntry({
        type: 'refund',
        source: 'paypal',
        external_id: external_charge_id,
        amountMinor: -Math.abs(amount_minor),
        currency: currency.toUpperCase(),
        metadata: { reason },
      });

      return res.status(200).json({ success: true });
    }

    return res.status(400).json({ error: 'Unsupported provider' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ error: message });
  }
});


