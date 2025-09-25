import React, { useEffect, useState } from 'react';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { supabase } from '../helpers/_publicConfigs';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

function StripeCheckoutForm({ packId, userId }: { packId: string; userId?: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const createAndConfirm = async () => {
    setLoading(true);
    setMessage(null);
    setResult(null);
    try {
      const res = await fetch('/api/payments/coins/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'stripe', pack_id: packId, user_id: userId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create PaymentIntent');

      if (!stripe || !elements) throw new Error('Stripe not initialized');
      const card = elements.getElement(CardElement);
      if (!card) throw new Error('Card element not ready');

      const { error, paymentIntent } = await stripe.confirmCardPayment(json.client_secret, {
        payment_method: { card },
      });
      if (error) throw new Error(error.message || 'Payment failed');

      setResult(paymentIntent);
      setMessage('Payment confirmed. Finalizing locally (dev only)...');

      // DEV-ONLY finalize path (credits coins without webhook)
      try {
        const res2 = await fetch('/api/payments/coins/finalize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: 'stripe', payment_intent_id: paymentIntent?.id }),
        });
        if (!res2.ok) {
          const errJson = await res2.json().catch(() => ({} as any));
          setMessage(`Finalize failed: ${errJson.error || res2.statusText}`);
        } else {
          setMessage('Payment finalized. Coins should now be credited.');
        }
      } catch {}
    } catch (e: any) {
      setMessage(e.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <CardElement options={{ hidePostalCode: true }} />
      <button onClick={createAndConfirm} disabled={loading || !stripe}>
        {loading ? 'Processing...' : 'Pay & Confirm'}
      </button>
      {message && <div style={{ color: '#374151' }}>{message}</div>}
      {result && (
        <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(result, null, 2)}</pre>
      )}
      <p style={{ fontSize: 12, color: '#6b7280' }}>
        Note: Coins are credited by the webhook. Ensure Stripe CLI is forwarding events to
        /api/webhooks/stripe or the coins won’t appear.
      </p>
    </div>
  );
}

export default function TestCoinsCheckout() {
  const [provider, setProvider] = useState<'stripe' | 'paypal'>('stripe');
  const [packId, setPackId] = useState('small_gbp');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | undefined>(undefined);

  useEffect(() => {
    // Load current user id from Supabase session
    supabase.auth.getUser().then(({ data }) => {
      const id = data?.user?.id;
      if (id) setUserId(id);
    }).catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/payments/coins/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, pack_id: packId, user_id: userId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Request failed');
      setResult(json);
    } catch (err: any) {
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '2rem auto', padding: 16 }}>
      <h1>Test Coins Checkout</h1>
      <p>Use a valid pack_id from public.coin_packs (e.g., small_gbp, medium_gbp, large_gbp).</p>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        <label>
          Provider
          <select value={provider} onChange={(e) => setProvider(e.target.value as 'stripe' | 'paypal')} style={{ marginLeft: 8 }}>
            <option value="stripe">Stripe</option>
            <option value="paypal">PayPal</option>
          </select>
        </label>
        <label>
          Pack ID
          <input value={packId} onChange={(e) => setPackId(e.target.value)} placeholder="small_gbp" style={{ marginLeft: 8 }} />
        </label>
        <div style={{ fontSize: 12, color: '#6b7280' }}>
          User ID: {userId || 'Not signed in'}
        </div>
        <button type="submit" disabled={loading}>{loading ? 'Processing...' : 'Create Checkout'}</button>
      </form>

      {error && (
        <div style={{ marginTop: 16, color: '#b91c1c' }}>Error: {error}</div>
      )}

      {result && (
        <div style={{ marginTop: 16 }}>
          <h3>Response</h3>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(result, null, 2)}</pre>
          {result.approve_url && (
            <p>
              <a href={result.aprove_url || result.approve_url} target="_blank" rel="noreferrer">Open PayPal Approval</a>
            </p>
          )}
        </div>
      )}

      {provider === 'stripe' && (
        <div style={{ marginTop: 24 }}>
          <h3>Enter Test Card</h3>
          <Elements stripe={stripePromise}>
            <StripeCheckoutForm packId={packId} userId={userId} />
          </Elements>
        </div>
      )}
    </div>
  );
}


