#!/usr/bin/env node
/*
  Daily reconciliation script
  - Calls admin reconciliation endpoints for Stripe and PayPal
  - Logs mismatches and exits non-zero if above threshold
*/

const fetch = global.fetch || require('node-fetch');

function formatISODate(date) {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function main() {
  const baseUrl = process.env.ADMIN_BASE_URL || 'http://localhost:3000';
  const adminBearer = process.env.ADMIN_BEARER_TOKEN;
  const thresholdMinor = parseInt(process.env.RECON_THRESHOLD_MINOR || '100', 10); // default £1.00

  if (!adminBearer) {
    console.error('ADMIN_BEARER_TOKEN is required to authenticate admin endpoints');
    process.exit(2);
  }

  const headers = { Authorization: `Bearer ${adminBearer}` };

  // Reconcile yesterday UTC window
  const now = new Date();
  const y = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  const start = `${formatISODate(y)}T00:00:00Z`;
  const end = `${formatISODate(y)}T23:59:59Z`;

  const urls = [
    `${baseUrl}/api/admin/reconcile/stripe?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
    `${baseUrl}/api/admin/reconcile/paypal?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
  ];

  let hasSevereMismatch = false;

  for (const url of urls) {
    try {
      const resp = await fetch(url, { headers });
      const json = await resp.json();
      if (!resp.ok) {
        console.error(`[RECON] ${url} -> HTTP ${resp.status}`, json);
        hasSevereMismatch = true;
        continue;
      }
      console.log(`[RECON] Result for ${url}`);
      console.log(JSON.stringify(json, null, 2));

      const mismatches = json.mismatches || {};
      for (const [k, v] of Object.entries(mismatches)) {
        if (typeof v === 'number' && Math.abs(v) > thresholdMinor) {
          console.error(`[RECON][ALERT] ${k} mismatch ${v} exceeds threshold ${thresholdMinor}`);
          hasSevereMismatch = true;
        }
      }
    } catch (err) {
      console.error(`[RECON] Failed to reconcile ${url}:`, err.message || err);
      hasSevereMismatch = true;
    }
  }

  if (hasSevereMismatch) {
    process.exit(1);
  }

  console.log('[RECON] All reconciliations within threshold');
}

main();


