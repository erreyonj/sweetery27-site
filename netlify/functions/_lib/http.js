/**
 * Shared HTTP helpers for Netlify Functions.
 *
 * Keeps CJS to match the rest of the functions (portfolio-images.js etc.)
 * and avoid ESM bundling quirks on Netlify.
 */

const DEFAULT_ALLOWED_METHODS = ['GET', 'POST', 'OPTIONS'];

function allowedOrigin() {
  const prod = process.env.URL;
  const preview = process.env.DEPLOY_PRIME_URL;
  return prod || preview || '*';
}

function baseHeaders(methods) {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': allowedOrigin(),
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature',
    'Access-Control-Allow-Methods': (methods || DEFAULT_ALLOWED_METHODS).join(', '),
    'Cache-Control': 'no-store',
  };
}

function json(statusCode, body, extraHeaders) {
  return {
    statusCode,
    headers: { ...baseHeaders(), ...(extraHeaders || {}) },
    body: JSON.stringify(body),
  };
}

function text(statusCode, body, extraHeaders) {
  const headers = { ...baseHeaders(), ...(extraHeaders || {}) };
  headers['Content-Type'] = 'text/plain; charset=utf-8';
  return { statusCode, headers, body: String(body) };
}

function preflight(methods) {
  return {
    statusCode: 204,
    headers: baseHeaders(methods),
    body: '',
  };
}

function requireMethod(event, allowed) {
  const allowList = Array.isArray(allowed) ? allowed : [allowed];
  if (event.httpMethod === 'OPTIONS') return { preflight: preflight(allowList.concat('OPTIONS')) };
  if (!allowList.includes(event.httpMethod)) {
    return { error: json(405, { message: `Method ${event.httpMethod} not allowed` }) };
  }
  return {};
}

function requireEnv(names) {
  const missing = (Array.isArray(names) ? names : [names]).filter((n) => !process.env[n]);
  if (missing.length) {
    return {
      error: json(500, {
        message: `Server misconfigured: missing env var${missing.length > 1 ? 's' : ''} ${missing.join(', ')}`,
      }),
    };
  }
  return {};
}

function readRawBody(event) {
  if (!event.body) return '';
  return event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
}

function readJson(event) {
  const raw = readRawBody(event);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (_) {
    const error = json(400, { message: 'Invalid JSON body' });
    const err = new Error('invalid_json');
    err.response = error;
    throw err;
  }
}

function baseUrl() {
  return process.env.URL || process.env.DEPLOY_PRIME_URL || '';
}

function isValidEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

module.exports = {
  json,
  text,
  preflight,
  requireMethod,
  requireEnv,
  readRawBody,
  readJson,
  baseUrl,
  isValidEmail,
};
