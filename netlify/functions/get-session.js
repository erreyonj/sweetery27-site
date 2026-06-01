/**
 * GET /api/get-session?session_id=cs_...
 *
 * Retrieves a Stripe Checkout Session (expanded with line_items and
 * customer_details) and returns a minimal, whitelisted shape safe to
 * render on success.html without leaking sensitive data.
 */

const { json, requireMethod, requireEnv } = require('./_lib/http');
const { getStripe } = require('./_lib/stripe');

function shapeLineItem(li) {
  if (!li) return null;
  return {
    description: li.description || (li.price && li.price.nickname) || '',
    quantity: li.quantity || 1,
    amount_total: li.amount_total || 0,
    currency: li.currency || 'usd',
  };
}

function shapeSession(session) {
  const items = ((session.line_items && session.line_items.data) || []).map(shapeLineItem).filter(Boolean);
  const customer = session.customer_details || {};
  return {
    id: session.id,
    status: session.status,
    payment_status: session.payment_status,
    amount_total: session.amount_total || 0,
    currency: session.currency || 'usd',
    customer_email: customer.email || session.customer_email || null,
    metadata: session.metadata || {},
    items,
  };
}

exports.handler = async (event) => {
  const method = requireMethod(event, 'GET');
  if (method.preflight) return method.preflight;
  if (method.error) return method.error;

  const envCheck = requireEnv(['STRIPE_SECRET_KEY']);
  if (envCheck.error) return envCheck.error;

  const sessionId = (event.queryStringParameters && event.queryStringParameters.session_id) || '';
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return json(400, { message: 'Missing or invalid session_id' });
  }

  const stripe = getStripe();
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['line_items', 'customer_details'],
    });
    return json(200, shapeSession(session));
  } catch (err) {
    console.error('get-session', err);
    if (err && (err.code === 'resource_missing' || err.statusCode === 404)) {
      return json(404, { message: 'Session not found' });
    }
    const statusCode = err && err.type && String(err.type).startsWith('Stripe') ? 502 : 500;
    return json(statusCode, { message: 'Unable to load order summary' });
  }
};
