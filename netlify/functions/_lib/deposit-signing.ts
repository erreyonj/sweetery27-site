/**
 * HMAC-SHA256 signing for deposit payment links.
 *
 * Signed payload: `${order}|${amountCents}|${emailLower}|${exp}`
 * where amountCents is an integer and exp is a unix timestamp (seconds).
 */

import crypto from 'crypto'
import { errorMessage } from './http.js'

export type DepositSignParams = {
  order?: unknown
  amount?: unknown
  email?: unknown
  exp?: unknown
}

class DepositSecretError extends Error {
  code = 'deposit_secret_missing'
}

function getSecret() {
  const secret = process.env.DEPOSIT_SIGNING_SECRET
  if (!secret || secret.length < 16) {
    throw new DepositSecretError('DEPOSIT_SIGNING_SECRET is missing or too short')
  }
  return secret
}

export function toAmountCents(amount: unknown) {
  const n = typeof amount === 'string' ? Number(amount) : amount
  if (!Number.isFinite(n as number)) return NaN
  return Math.round((n as number) * 100)
}

export function canonicalPayload({ order, amount, email, exp }: DepositSignParams) {
  const amountCents = toAmountCents(amount)
  const emailLower = String(email || '').trim().toLowerCase()
  return `${String(order || '').trim()}|${amountCents}|${emailLower}|${String(exp)}`
}

export function sign(params: DepositSignParams) {
  const secret = getSecret()
  const payload = canonicalPayload(params)
  const mac = crypto.createHmac('sha256', secret).update(payload).digest('hex')
  return mac
}

function timingSafeEqualHex(a: string, b: string) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
  } catch {
    return false
  }
}

export function verify(params: DepositSignParams, sig: unknown) {
  if (!sig) return { ok: false as const, reason: 'missing_signature' }
  let expected: string
  try {
    expected = sign(params)
  } catch (err) {
    const code = err && typeof err === 'object' && 'code' in err && typeof err.code === 'string' ? err.code : 'sign_error'
    return { ok: false as const, reason: code, detail: errorMessage(err) }
  }
  if (!timingSafeEqualHex(expected, String(sig))) {
    return { ok: false as const, reason: 'bad_signature' }
  }
  const now = Math.floor(Date.now() / 1000)
  const exp = Number(params.exp)
  if (!Number.isFinite(exp) || exp <= 0) return { ok: false as const, reason: 'bad_exp' }
  if (exp < now) return { ok: false as const, reason: 'expired' }
  return { ok: true as const }
}
