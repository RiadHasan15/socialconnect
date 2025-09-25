// Minimal PayPal SDK wrapper with OAuth and Orders API

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_SECRET = process.env.PAYPAL_SECRET;
const PAYPAL_API_BASE = process.env.PAYPAL_API_BASE || 'https://api-m.paypal.com'; // use sandbox URL for sandbox

async function getAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_SECRET) {
    throw new Error('PayPal not configured');
  }
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
  const resp = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!resp.ok) throw new Error(`PayPal auth failed: ${resp.status}`);
  const json = (await resp.json()) as { access_token: string };
  return json.access_token;
}

export interface PayPalOrderCreateParams {
  value: string; // string currency amount, e.g., "9.99"
  currency: string; // e.g., "GBP"
  customId: string; // custom metadata, e.g., user/pack context
  returnUrl?: string;
  cancelUrl?: string;
}

export async function createPayPalOrder(params: PayPalOrderCreateParams) {
  const token = await getAccessToken();
  const resp = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          amount: {
            currency_code: params.currency,
            value: params.value,
          },
          custom_id: params.customId,
        },
      ],
      application_context: {
        return_url: params.returnUrl,
        cancel_url: params.cancelUrl,
      },
    }),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`PayPal order create failed: ${resp.status} ${text}`);
  }
  return (await resp.json()) as any;
}



