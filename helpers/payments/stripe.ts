import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  // eslint-disable-next-line no-console
  console.warn('STRIPE_SECRET_KEY is not set. Stripe server SDK will be disabled.');
}

export const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, {
      apiVersion: '2024-06-20',
    })
  : (null as unknown as Stripe);

export interface CreatePaymentIntentParams {
  amountInMinor: number;
  currency: string;
  metadata?: Record<string, string>;
  customerId?: string;
}

export async function createPaymentIntent(params: CreatePaymentIntentParams) {
  if (!stripe) {
    throw new Error('Stripe is not configured');
  }

  const intent = await stripe.paymentIntents.create({
    amount: params.amountInMinor,
    currency: params.currency,
    metadata: params.metadata,
    customer: params.customerId,
    automatic_payment_methods: { enabled: true },
  });

  return intent;
}


