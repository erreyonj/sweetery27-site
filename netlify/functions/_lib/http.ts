/**
 * Shared HTTP helpers for Netlify Functions.
 */

export type FunctionResult = {
  statusCode: number
  headers: Record<string, string>
  body: string
}

export type NetlifyEvent = {
  httpMethod?: string
  headers?: Record<string, string | undefined> | null
  queryStringParameters?: Record<string, string | undefined> | null
  body?: string | null
  isBase64Encoded?: boolean
}

export class JsonBodyError extends Error {
  response: FunctionResult

  constructor(response: FunctionResult) {
    super('invalid_json')
    this.response = response
  }
}

const DEFAULT_ALLOWED_METHODS = ['GET', 'POST', 'OPTIONS']

function allowedOrigin() {
  const prod = process.env.URL
  const preview = process.env.DEPLOY_PRIME_URL
  return prod || preview || '*'
}

function baseHeaders(methods?: string[]) {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': allowedOrigin(),
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature',
    'Access-Control-Allow-Methods': (methods || DEFAULT_ALLOWED_METHODS).join(', '),
    'Cache-Control': 'no-store',
  }
}

export function json(statusCode: number, body: unknown, extraHeaders?: Record<string, string>): FunctionResult {
  return {
    statusCode,
    headers: { ...baseHeaders(), ...(extraHeaders || {}) },
    body: JSON.stringify(body),
  }
}

export function text(statusCode: number, body: unknown, extraHeaders?: Record<string, string>): FunctionResult {
  const headers = { ...baseHeaders(), ...(extraHeaders || {}) }
  headers['Content-Type'] = 'text/plain; charset=utf-8'
  return { statusCode, headers, body: String(body) }
}

export function preflight(methods?: string[]): FunctionResult {
  return {
    statusCode: 204,
    headers: baseHeaders(methods),
    body: '',
  }
}

export function requireMethod(event: NetlifyEvent, allowed: string | string[]) {
  const allowList = Array.isArray(allowed) ? allowed : [allowed]
  if (event.httpMethod === 'OPTIONS') return { preflight: preflight(allowList.concat('OPTIONS')) }
  if (!allowList.includes(event.httpMethod || '')) {
    return { error: json(405, { message: `Method ${event.httpMethod} not allowed` }) }
  }
  return {}
}

export function requireEnv(names: string | string[]) {
  const missing = (Array.isArray(names) ? names : [names]).filter((n) => !process.env[n])
  if (missing.length) {
    return {
      error: json(500, {
        message: `Server misconfigured: missing env var${missing.length > 1 ? 's' : ''} ${missing.join(', ')}`,
      }),
    }
  }
  return {}
}

export function readRawBody(event: NetlifyEvent) {
  if (!event.body) return ''
  return event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body
}

export function readJson(event: NetlifyEvent): Record<string, unknown> {
  const raw = readRawBody(event)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return {}
  } catch {
    throw new JsonBodyError(json(400, { message: 'Invalid JSON body' }))
  }
}

export function baseUrl() {
  return process.env.URL || process.env.DEPLOY_PRIME_URL || ''
}

export function isValidEmail(value: unknown) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function errorMessage(err: unknown, fallback = '') {
  return err instanceof Error && err.message ? err.message : fallback
}

export function isStripeError(err: unknown) {
  return !!err && typeof err === 'object' && 'type' in err && typeof err.type === 'string' && err.type.startsWith('Stripe')
}
