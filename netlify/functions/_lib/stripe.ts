/**
 * Lazy Stripe client singleton.
 *
 * Avoids recreating the SDK per invocation and pins the API version
 * so Stripe API upgrades don't silently change server behavior.
 */

import Stripe from 'stripe'

export const STRIPE_API_VERSION = '2024-06-20'

let cached: Stripe | null = null

export function getStripe() {
  if (cached) return cached
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    const err = new Error('STRIPE_SECRET_KEY is not configured') as Error & { code: string }
    err.code = 'stripe_key_missing'
    throw err
  }
  cached = new Stripe(key, {
    // Stripe types only list the latest API version; keep the pinned runtime version.
    apiVersion: STRIPE_API_VERSION as unknown as NonNullable<ConstructorParameters<typeof Stripe>[1]>['apiVersion'],
    maxNetworkRetries: 2,
    appInfo: { name: 'sweetery27-site', version: '1.0.0' },
  })
  return cached
}
