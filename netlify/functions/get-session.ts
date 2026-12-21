/**
 * GET /api/get-session?session_id=cs_...
 *
 * Retrieves a Stripe Checkout Session (expanded with line_items and
 * customer_details) and returns a minimal, whitelisted shape safe to
 * render on success.html without leaking sensitive data.
 */

import type Stripe from 'stripe'
import { json, requireMethod, requireEnv, isStripeError, type NetlifyEvent } from './_lib/http.js'
import { getStripe } from './_lib/stripe.js'

function shapeLineItem(li: Stripe.LineItem | null | undefined) {
  if (!li) return null
  return {
    description: li.description || (li.price && li.price.nickname) || '',
    quantity: li.quantity || 1,
    amount_total: li.amount_total || 0,
    currency: li.currency || 'usd',
  }
}

function shapeSession(session: Stripe.Checkout.Session) {
  const items = ((session.line_items && session.line_items.data) || []).map(shapeLineItem).filter(Boolean)
  const customer = session.customer_details || { email: null }
  return {
    id: session.id,
    status: session.status,
    payment_status: session.payment_status,
    amount_total: session.amount_total || 0,
    currency: session.currency || 'usd',
    customer_email: customer.email || session.customer_email || null,
    metadata: session.metadata || {},
    items,
  }
}

export async function handler(event: NetlifyEvent) {
  const method = requireMethod(event, 'GET')
  if (method.preflight) return method.preflight
  if (method.error) return method.error

  const envCheck = requireEnv(['STRIPE_SECRET_KEY'])
  if (envCheck.error) return envCheck.error

  const sessionId = (event.queryStringParameters && event.queryStringParameters.session_id) || ''
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return json(400, { message: 'Missing or invalid session_id' })
  }

  const stripe = getStripe()
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['line_items', 'customer_details'],
    })
    return json(200, shapeSession(session))
  } catch (err) {
    console.error('get-session', err)
    const code = err && typeof err === 'object' && 'code' in err ? err.code : undefined
    const statusCodeField = err && typeof err === 'object' && 'statusCode' in err ? err.statusCode : undefined
    if (code === 'resource_missing' || statusCodeField === 404) {
      return json(404, { message: 'Session not found' })
    }
    const statusCode = isStripeError(err) ? 502 : 500
    return json(statusCode, { message: 'Unable to load order summary' })
  }
}
