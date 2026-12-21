/**
 * POST /api/webhook - Stripe checkout.session.completed handler
 *
 * Verifies the Stripe signature against the raw body and fires two
 * Resend emails (customer receipt + internal ops notification).
 */

import { Resend } from 'resend'
import type Stripe from 'stripe'

import { text, requireMethod, requireEnv, readRawBody, errorMessage, type NetlifyEvent } from './_lib/http.js'
import { getStripe } from './_lib/stripe.js'

const OPS_EMAIL = process.env.OPS_EMAIL || 'hello@sweetery27.com'
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'orders@sweetery27.com'

function formatAmount(amountTotal: unknown, currency: unknown) {
  const cents = Number(amountTotal) || 0
  const c = String(currency || 'usd').toUpperCase()
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: c }).format(cents / 100)
  } catch {
    return `$${(cents / 100).toFixed(2)}`
  }
}

function customerTemplate({ isDeposit, amount, order }: { isDeposit: boolean; amount: string; order: string | null }) {
  if (isDeposit) {
    return {
      subject: 'Your Sweetery 27 deposit is confirmed',
      html: `<p>Thanks for your deposit${order ? ` on order <strong>${order}</strong>` : ''}!</p>
        <p>We've received <strong>${amount}</strong> and will follow up shortly with your final quote and next steps.</p>
        <p>- Sweetery 27</p>`,
    }
  }
  return {
    subject: 'Your Sweetery 27 order is confirmed',
    html: `<p>Your order is locked in! We can't wait to bake for you.</p>
      <p>Total: <strong>${amount}</strong></p>
      <p>We'll follow up closer to pickup with any final details.</p>
      <p>- Sweetery 27</p>`,
  }
}

function opsTemplate({ isDeposit, amount, email, order }: { isDeposit: boolean; amount: string; email: string | null; order: string | null }) {
  const subject = isDeposit ? 'New deposit received' : 'New drop order received'
  const lines = [
    `<p>Payment type: <strong>${isDeposit ? 'deposit' : 'drop'}</strong></p>`,
    `<p>Amount: <strong>${amount}</strong></p>`,
    email ? `<p>Customer: <a href="mailto:${email}">${email}</a></p>` : '',
    order ? `<p>Order ref: <strong>${order}</strong></p>` : '',
  ].filter(Boolean)
  return { subject, html: lines.join('') }
}

async function sendNotifications(session: Stripe.Checkout.Session) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('webhook: RESEND_API_KEY missing, skipping email')
    return
  }
  const resend = new Resend(process.env.RESEND_API_KEY)

  const metadata = session.metadata || {}
  const isDeposit = metadata.type === 'deposit'
  const amount = formatAmount(session.amount_total, session.currency)
  const email =
    (session.customer_details && session.customer_details.email) ||
    session.customer_email ||
    metadata.email ||
    null
  const order = metadata.order || null

  const customer = customerTemplate({ isDeposit, amount, order })
  const ops = opsTemplate({ isDeposit, amount, email, order })

  const tasks: Promise<unknown>[] = []
  if (email) {
    tasks.push(
      resend.emails
        .send({ from: FROM_EMAIL, to: email, subject: customer.subject, html: customer.html })
        .catch((err) => console.error('webhook: customer email failed', err))
    )
  }
  tasks.push(
    resend.emails
      .send({ from: FROM_EMAIL, to: OPS_EMAIL, subject: ops.subject, html: ops.html })
      .catch((err) => console.error('webhook: ops email failed', err))
  )
  await Promise.all(tasks)
}

export async function handler(event: NetlifyEvent) {
  const method = requireMethod(event, 'POST')
  if (method.preflight) return method.preflight
  if (method.error) return method.error

  const envCheck = requireEnv(['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'])
  if (envCheck.error) return envCheck.error

  const sig = event.headers && (event.headers['stripe-signature'] || event.headers['Stripe-Signature'])
  if (!sig) return text(400, 'Missing Stripe signature')

  const rawBody = readRawBody(event)
  const stripe = getStripe()
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!webhookSecret) return text(500, 'Server misconfigured: missing env var STRIPE_WEBHOOK_SECRET')

  let stripeEvent: Stripe.Event
  try {
    stripeEvent = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)
  } catch (err) {
    const message = errorMessage(err, 'Unknown error')
    console.error('webhook signature verification failed', message)
    return text(400, `Webhook Error: ${message}`)
  }

  try {
    if (stripeEvent.type === 'checkout.session.completed') {
      await sendNotifications(stripeEvent.data.object as Stripe.Checkout.Session)
    }
    return text(200, 'ok')
  } catch (err) {
    console.error('webhook handler error', err)
    return text(200, 'ok')
  }
}
