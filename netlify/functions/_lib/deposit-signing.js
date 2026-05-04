/**
 * HMAC-SHA256 signing for deposit payment links.
 *
 * Signed payload: `${order}|${amountCents}|${emailLower}|${exp}`
 * where amountCents is an integer and exp is a unix timestamp (seconds).
 */

const crypto = require('crypto');

function getSecret() {
  const secret = process.env.DEPOSIT_SIGNING_SECRET;
  if (!secret || secret.length < 16) {
    const err = new Error('DEPOSIT_SIGNING_SECRET is missing or too short');
    err.code = 'deposit_secret_missing';
    throw err;
  }
  return secret;
}

function toAmountCents(amount) {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * 100);
}

function canonicalPayload({ order, amount, email, exp }) {
  const amountCents = toAmountCents(amount);
  const emailLower = String(email || '').trim().toLowerCase();
  return `${String(order || '').trim()}|${amountCents}|${emailLower}|${String(exp)}`;
}

function sign(params) {
  const secret = getSecret();
  const payload = canonicalPayload(params);
  const mac = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return mac;
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch (_) {
    return false;
  }
}

function verify(params, sig) {
  if (!sig) return { ok: false, reason: 'missing_signature' };
  let expected;
  try {
    expected = sign(params);
  } catch (err) {
    return { ok: false, reason: err.code || 'sign_error', detail: err.message };
  }
  if (!timingSafeEqualHex(expected, String(sig))) {
    return { ok: false, reason: 'bad_signature' };
  }
  const now = Math.floor(Date.now() / 1000);
  const exp = Number(params.exp);
  if (!Number.isFinite(exp) || exp <= 0) return { ok: false, reason: 'bad_exp' };
  if (exp < now) return { ok: false, reason: 'expired' };
  return { ok: true };
}

module.exports = { sign, verify, canonicalPayload, toAmountCents };
