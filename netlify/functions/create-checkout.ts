import crypto from 'crypto'
import { json, requireMethod, requireEnv, readJson, baseUrl, JsonBodyError, isStripeError, type NetlifyEvent } from './_lib/http.js'
import { getStripe } from './_lib/stripe.js'

/**
 * POST /api/create-checkout
 *
 * Body: { items: [{ itemId: string, qty: number }, ...] }
 *
 * Maps each itemId to a Stripe Price ID from env (STRIPE_PRICE_*),
 * creates a Stripe Payment Link, and returns { url }.
 *
 * The browser never sees price IDs - it only sends opaque itemIds.
 */

/**
 * Whitelist of purchasable drop items -> env var holding the Stripe Price ID.
 * Add new items here as the drop menu grows.
 */
const ITEM_PRICE_ENV: Record<string, string> = {
  'bb-vanilla': 'STRIPE_PRICE_BB_VANILLA',
  'strawberry-bc': 'STRIPE_PRICE_STRAWBERRY_BC',
  'chocolate-mocha': 'STRIPE_PRICE_CHOCOLATE_MOCHA',
}

function resolveLineItems(items: unknown) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'cart_empty' as const }
  }
  const lineItems: { price: string; quantity: number }[] = []
  for (const raw of items) {
    if (!raw || typeof raw !== 'object') return { error: 'bad_item_shape' as const }
    const item = raw as { itemId?: unknown; qty?: unknown }
    const itemId = String(item.itemId || '').trim()
    const qty = Number(item.qty)
    if (!itemId || !ITEM_PRICE_ENV[itemId]) return { error: `unknown_item:${itemId}` }
    if (!Number.isInteger(qty) || qty <= 0 || qty > 99) return { error: `bad_qty:${itemId}` }
    const envName = ITEM_PRICE_ENV[itemId]
    const priceId = process.env[envName]
    if (!priceId) return { error: `missing_price_env:${envName}` }
    lineItems.push({ price: priceId, quantity: qty })
  }
  return { lineItems }
}

export async function handler(event: NetlifyEvent) {
  const method = requireMethod(event, 'POST')
  if (method.preflight) return method.preflight
  if (method.error) return method.error

  const envCheck = requireEnv(['STRIPE_SECRET_KEY', 'URL'])
  if (envCheck.error) return envCheck.error

  let body: Record<string, unknown>
  try {
    body = readJson(event)
  } catch (err) {
    return err instanceof JsonBodyError ? err.response : json(400, { message: 'Invalid JSON body' })
  }

  const resolved = resolveLineItems(body.items)
  if (!('lineItems' in resolved) || !resolved.lineItems) {
    return json(400, { message: 'Invalid cart', code: 'error' in resolved ? resolved.error : 'cart_empty' })
  }

  const stripe = getStripe()
  const requestId =
    (typeof crypto.randomUUID === 'function' && crypto.randomUUID()) ||
    crypto.randomBytes(12).toString('hex')

  try {
    const paymentLink = await stripe.paymentLinks.create(
      {
        line_items: resolved.lineItems,
        after_completion: {
          type: 'redirect',
          redirect: {
            url: `${baseUrl()}/success.html?type=drop&session_id={CHECKOUT_SESSION_ID}`,
          },
        },
        allow_promotion_codes: false,
        restrictions: { completed_sessions: { limit: 1 } },
        metadata: { type: 'drop', request_id: requestId },
      },
      { idempotencyKey: `drop_${requestId}` }
    )

    return json(200, { url: paymentLink.url })
  } catch (err) {
    console.error('create-checkout', err)
    const statusCode = isStripeError(err) ? 502 : 500
    return json(statusCode, {
      message: 'Unable to start checkout. Please try again.',
    })
  }
}
