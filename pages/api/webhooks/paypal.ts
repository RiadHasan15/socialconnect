import type { NextApiRequest, NextApiResponse } from 'next';
import { insertLedgerEntry, creditWallet } from '../../../helpers/payments/ledger';
import { NotificationService } from '../../../helpers/notificationService';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // TODO: validate PayPal webhook (transmission id, cert url, signature, etc.)
    const event = req.body as any;

    const eventType = event?.event_type as string | undefined;
    if (!eventType) return res.status(400).json({ error: 'Invalid event' });

    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      const resource = event.resource;
      const amount = resource?.amount?.value;
      const currency = resource?.amount?.currency_code;
      const captureId = resource?.id;
      const customId = resource?.supplementary_data?.related_ids?.order_id
        ? undefined
        : resource?.custom_id;

      let meta: Record<string, any> = {};
      try {
        if (customId) meta = JSON.parse(customId);
      } catch {}

      const amountMinor = Math.round(parseFloat(amount) * 100);
      await insertLedgerEntry({
        type: 'payment_in',
        source: 'paypal',
        external_id: captureId,
        amountMinor,
        currency,
        metadata: meta,
      });

      if (meta.kind === 'coins_purchase' && meta.user_id && meta.coins) {
        await creditWallet(meta.user_id, parseInt(meta.coins, 10));
        await insertLedgerEntry({
          type: 'coin_credit',
          source: 'system',
          external_id: captureId,
          amountMinor: 0,
          currency,
          user_id: meta.user_id,
          metadata: { reason: 'coins_credit_after_payment', coins: meta.coins },
        });

        const coins = parseInt(meta.coins, 10);
        await NotificationService.createNotification(
          meta.user_id,
          'premium_purchase',
          '✅ Coins credited',
          `${coins} coins have been added to your wallet`,
          { coins, provider: 'paypal', capture_id: captureId }
        );
      }
    }

    if (eventType === 'PAYMENT.CAPTURE.REFUNDED') {
      const resource = event.resource;
      const amount = resource?.amount?.value;
      const currency = resource?.amount?.currency_code;
      const captureId = resource?.id;
      const amountMinor = Math.round(parseFloat(amount) * 100);
      await insertLedgerEntry({
        type: 'refund',
        source: 'paypal',
        external_id: captureId,
        amountMinor: -Math.abs(amountMinor),
        currency,
        metadata: { reason: 'capture_refunded' },
      });
    }

    if (eventType === 'CUSTOMER.DISPUTE.CREATED') {
      const resource = event.resource;
      const disputeAmount = Math.round(parseFloat(resource?.disputed_transactions?.[0]?.gross_amount?.value || '0') * 100);
      const disputeCurrency = (resource?.disputed_transactions?.[0]?.gross_amount?.currency_code || 'GBP').toUpperCase();
      
      await insertLedgerEntry({
        type: 'chargeback',
        source: 'paypal',
        external_id: resource?.dispute_id,
        amountMinor: disputeAmount,
        currency: disputeCurrency,
        metadata: {
          reason: resource?.reason,
          status: resource?.status,
          dispute_life_cycle_stage: resource?.dispute_life_cycle_stage,
          transaction_id: resource?.disputed_transactions?.[0]?.seller_transaction_id,
        },
      });
      
      console.log(`PayPal dispute created: ${resource?.dispute_id}`);
    }

    if (eventType === 'CUSTOMER.DISPUTE.RESOLVED') {
      const resource = event.resource;
      
      await insertLedgerEntry({
        type: 'chargeback',
        source: 'paypal',
        external_id: `${resource?.dispute_id}_resolved`,
        amountMinor: 0, // No amount change, just status update
        currency: 'GBP', // Default, actual currency should be from original dispute
        metadata: {
          original_dispute_id: resource?.dispute_id,
          outcome: resource?.outcome,
          status: resource?.status,
          dispute_life_cycle_stage: resource?.dispute_life_cycle_stage,
        },
      });
      
      console.log(`PayPal dispute resolved: ${resource?.dispute_id} with outcome ${resource?.outcome}`);
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(400).json({ error: message });
  }
}


