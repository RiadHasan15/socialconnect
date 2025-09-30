import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { buffer } from 'micro';
import { insertLedgerEntry, creditWallet } from '../../../helpers/payments/ledger';
import { NotificationService } from '../../../helpers/notificationService';
import { activateEntitlement, revokeEntitlement } from '../../../helpers/payments/entitlements';
import { assessFraudRisk, applyFraudHold } from '../../../helpers/antifraudService';
import { supabaseServer } from '../../../helpers/supabaseServer';
import { AutomatedQuestService } from '../../../helpers/automatedQuestService';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET as string;
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY as string;
    if (!webhookSecret || !stripeSecretKey) {
      return res.status(500).json({ error: 'Stripe not configured' });
    }

    const buf = await buffer(req);
    const stripe = new Stripe(stripeSecretKey, { apiVersion: '2022-11-15' });
    const event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);

    if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object as Stripe.PaymentIntent;
      const amountMinor = pi.amount_received ?? pi.amount ?? 0;
      const currency = pi.currency.toUpperCase();
      const externalId = pi.id;
      const meta = (pi.metadata || {}) as Record<string, string>;

      // Insert payment record
      await insertLedgerEntry({
        type: 'payment_in',
        source: 'stripe',
        external_id: externalId,
        amountMinor,
        currency,
        user_id: meta.user_id || undefined,
        metadata: { ...meta },
      });

      if (meta.kind === 'coins_purchase' && meta.user_id && meta.coins) {
        const coins = parseInt(meta.coins, 10);
        
        // Assess fraud risk before crediting coins
        const fraudCheck = await assessFraudRisk({
          user_id: meta.user_id,
          amount_coins: coins,
          payment_method: 'stripe',
          metadata: { ...meta, payment_intent: externalId },
        });
        
        // Credit coins to wallet
        await creditWallet(meta.user_id, coins);
        
        // Insert coin credit entry with fraud assessment
        await insertLedgerEntry({
          type: 'coin_credit',
          source: 'system',
          external_id: externalId,
          amountMinor: 0,
          currency,
          user_id: meta.user_id,
          metadata: { 
            reason: 'coins_credit_after_payment', 
            coins: meta.coins,
            fraud_assessment: fraudCheck,
          },
        });
        
        // Apply fraud hold if required
        if (fraudCheck.hold_required && fraudCheck.hold_until) {
          await applyFraudHold(meta.user_id, coins, fraudCheck.hold_until);
          
          await NotificationService.createNotification(
            meta.user_id,
            'tip',
            '🔒 Coins under review',
            `${coins} coins credited but held for security review. Will be available after verification.`,
            { coins, provider: 'stripe', hold_until: fraudCheck.hold_until, risk_level: fraudCheck.risk_level }
          );
        } else {
          // Normal notification for low-risk transactions
          await NotificationService.createNotification(
            meta.user_id,
            'tip',
            '✅ Coins credited',
            `${coins} coins have been added to your wallet`,
            { coins, provider: 'stripe', payment_intent: externalId }
          );
        }

        // Process quest triggers for coin purchase (potential tip activity)
        try {
          await AutomatedQuestService.processTipQuest(meta.user_id, coins);
        } catch (questError) {
          console.log('Quest processing error for coin purchase (non-blocking):', questError);
        }
      }
    }

    if (event.type === 'charge.refunded') {
      const ch = event.data.object as Stripe.Charge;
      const amountMinor = ch.amount_refunded ?? 0;
      const currency = (ch.currency || 'gbp').toUpperCase();
      const externalId = ch.id;
      const meta = (ch.metadata || {}) as Record<string, string>;

      await insertLedgerEntry({
        type: 'refund',
        source: 'stripe',
        external_id: externalId,
        amountMinor: -Math.abs(amountMinor),
        currency,
        user_id: meta.user_id || undefined,
        creator_id: meta.creator_id || undefined,
        metadata: { reason: 'charge_refunded' },
      });
    }

    if (event.type === 'payment_intent.payment_failed') {
      const pi = event.data.object as Stripe.PaymentIntent;
      const meta = (pi.metadata || {}) as Record<string, string>;
      
      // Insert payment_failed ledger entry
      await insertLedgerEntry({
        type: 'refund',
        source: 'stripe',
        external_id: pi.id,
        amountMinor: pi.amount,
        currency: pi.currency.toUpperCase(),
        user_id: meta.user_id || undefined,
        metadata: { 
          failure_reason: pi.last_payment_error?.message,
          failure_code: pi.last_payment_error?.code,
        },
      });
      
      if (meta.user_id) {
        await NotificationService.createNotification(
          meta.user_id,
          'message',
          '❌ Payment failed',
          'Your payment could not be completed. Please try again.',
          { provider: 'stripe', payment_intent: pi.id }
        );
      }
    }

    if (event.type === 'charge.dispute.created') {
      const dispute = event.data.object as any;
      const chargeId = dispute.charge;
      
      // Insert dispute ledger entry
      await insertLedgerEntry({
        type: 'chargeback',
        source: 'stripe',
        external_id: dispute.id,
        amountMinor: dispute.amount,
        currency: dispute.currency.toUpperCase(),
        metadata: { 
          charge_id: chargeId,
          reason: dispute.reason,
          status: dispute.status,
          evidence_due_by: dispute.evidence_details?.due_by,
        },
      });
      
      console.log(`Dispute created: ${dispute.id} for charge ${chargeId}`);
    }

    if (event.type === 'charge.dispute.closed') {
      const closedDispute = event.data.object as any;
      
      // Update dispute status in metadata
      await insertLedgerEntry({
        type: 'chargeback',
        source: 'stripe',
        external_id: `${closedDispute.id}_closed`,
        amountMinor: 0, // No amount change, just status update
        currency: closedDispute.currency.toUpperCase(),
        metadata: { 
          original_dispute_id: closedDispute.id,
          status: closedDispute.status,
          outcome: closedDispute.outcome,
          closed_reason: closedDispute.outcome?.type,
        },
      });
      
      console.log(`Dispute closed: ${closedDispute.id} with outcome ${closedDispute.status}`);
    }

    if (event.type === 'customer.subscription.created') {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      const meta = (subscription.metadata || {}) as Record<string, string>;
      
      console.log(`Subscription created: ${subscription.id} for customer ${customerId}`);
      
      // You could insert a ledger entry here for subscription creation if needed
    }

    if (event.type === 'customer.subscription.updated') {
      const subscription = event.data.object as Stripe.Subscription;
      const meta = (subscription.metadata || {}) as Record<string, string>;
      
      // Handle subscription changes (plan upgrades, downgrades, etc.)
      console.log(`Subscription updated: ${subscription.id} - Status: ${subscription.status}`);
    }

    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription;
      const meta = (subscription.metadata || {}) as Record<string, string>;
      const userId = meta.user_id;
      const creatorId = meta.creator_id;
      
      if (userId && creatorId) {
        // Revoke entitlements when subscription is cancelled
        await revokeEntitlement({
          user_id: userId,
          creator_id: creatorId,
          status: 'canceled',
          last_invoice_id: subscription.latest_invoice as string,
        });
        
        console.log(`Subscription deleted: ${subscription.id} - Entitlements revoked`);
      }
    }

    if (event.type === 'invoice.paid') {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string | undefined;
      const subscriptionId = invoice.subscription as string | undefined;
      const amountMinor = invoice.amount_paid ?? 0;
      const currency = (invoice.currency || 'gbp').toUpperCase();
      const invoiceId = invoice.id;
      const meta = (invoice.metadata || {}) as Record<string, string>;
      const userId = meta.user_id;
      const creatorId = meta.creator_id;
      const planId = meta.plan_id || undefined;

      await insertLedgerEntry({
        type: 'payment_in',
        source: 'stripe',
        external_id: invoiceId,
        amountMinor,
        currency,
        user_id: userId,
        creator_id: creatorId,
        metadata: { kind: 'subscription_invoice', customerId, subscriptionId },
      });

      // Handle creator subscriptions
      if (meta.kind === 'creator_subscription' && userId && creatorId) {
        // Update subscription record with latest payment info
        if (supabaseServer) {
          await supabaseServer
            .from('subscriptions')
            .update({ 
              last_payment_at: new Date().toISOString(),
              stripe_subscription_id: subscriptionId 
            })
            .eq('subscriber_id', userId)
            .eq('creator_id', creatorId)
            .eq('status', 'active');
        }

        // Process quest triggers for first subscription
        try {
          await AutomatedQuestService.processSubscriptionQuest(userId);
        } catch (questError) {
          console.log('Quest processing error for subscription (non-blocking):', questError);
        }
      }
      // Handle platform subscriptions (PRO/ELITE)
      else if (userId && creatorId) {
        await activateEntitlement({
          user_id: userId,
          creator_id: creatorId,
          plan_id: planId,
          last_invoice_id: invoiceId,
        });
      }
    }

    if (event.type === 'invoice.voided' || event.type === 'invoice.marked_uncollectible') {
      const invoice = event.data.object as Stripe.Invoice;
      const invoiceId = invoice.id;
      const currency = (invoice.currency || 'gbp').toUpperCase();
      const meta = (invoice.metadata || {}) as Record<string, string>;
      const userId = meta.user_id;
      const creatorId = meta.creator_id;

      await insertLedgerEntry({
        type: 'refund',
        source: 'stripe',
        external_id: invoiceId,
        amountMinor: -(invoice.amount_paid ?? 0),
        currency,
        user_id: userId,
        creator_id: creatorId,
        metadata: { kind: 'subscription_voided' },
      });

      if (userId && creatorId) {
        await revokeEntitlement({
          user_id: userId,
          creator_id: creatorId,
          status: 'canceled',
          last_invoice_id: invoiceId,
        });
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return res.status(400).json({ error: message });
  }
}


