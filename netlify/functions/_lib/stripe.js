/**
 * Lazy Stripe client singleton.
 *
 * Avoids recreating the SDK per invocation and pins the API version
 * so Stripe API upgrades don't silently change server behavior.
 */

const STRIPE_API_VERSION = '2024-06-20';

let cached = null;

function getStripe() {
  if (cached) return cached;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    const err = new Error('STRIPE_SECRET_KEY is not configured');
    err.code = 'stripe_key_missing';
    throw err;
  }
  const Stripe = require('stripe');
  cached = Stripe(key, {
    apiVersion: STRIPE_API_VERSION,
    maxNetworkRetries: 2,
    appInfo: { name: 'sweetery27-site', version: '1.0.0' },
  });
  return cached;
}

module.exports = { getStripe, STRIPE_API_VERSION };
