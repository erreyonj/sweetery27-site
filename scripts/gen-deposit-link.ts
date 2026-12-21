#!/usr/bin/env node
/**
 * Generate a signed deposit link for a customer.
 *
 * Usage:
 *   npm run gen:deposit-link -- --order S27-0001 --amount 125 --email foo@bar.com [--ttl 7d] [--base https://sweetery27.com]
 *
 * Reads DEPOSIT_SIGNING_SECRET from the environment (or .env). Prints a
 * URL that can be copy/pasted into a customer email. The URL opens
 * /pay-deposit.html which POSTs the signed params to /api/create-deposit.
 *
 * This script mirrors the HMAC logic in netlify/functions/_lib/deposit-signing.ts
 * so the two stay compatible. Keep the canonical payload format in sync.
 */

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

function loadDotenv() {
  const envPath = path.resolve(process.cwd(), '.env')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let val = trimmed.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (process.env[key] == null) process.env[key] = val
  }
}

function parseArgs(argv: string[]) {
  const out: Record<string, string> = {}
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i]
    if (!key.startsWith('--')) continue
    const name = key.slice(2)
    const next = argv[i + 1]
    if (next == null || next.startsWith('--')) {
      out[name] = 'true'
    } else {
      out[name] = next
      i++
    }
  }
  return out
}

function parseTtlToSeconds(ttl: string | undefined) {
  if (!ttl) return 7 * 24 * 60 * 60
  const m = /^(\d+)([smhdw])$/.exec(String(ttl).trim())
  if (!m) {
    const n = Number(ttl)
    if (Number.isFinite(n) && n > 0) return Math.floor(n)
    throw new Error(`Invalid --ttl "${ttl}". Examples: 7d, 24h, 90m, 3600.`)
  }
  const n = Number(m[1])
  const unit = m[2] as 's' | 'm' | 'h' | 'd' | 'w'
  const mult = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 }[unit]
  return n * mult
}

function canonicalPayload({ order, amountCents, emailLower, exp }: { order: string; amountCents: number; emailLower: string; exp: number }) {
  return `${order}|${amountCents}|${emailLower}|${exp}`
}

function sign({ order, amountCents, emailLower, exp, secret }: { order: string; amountCents: number; emailLower: string; exp: number; secret: string }) {
  return crypto.createHmac('sha256', secret).update(canonicalPayload({ order, amountCents, emailLower, exp })).digest('hex')
}

function isValidEmail(value: string) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function main() {
  loadDotenv()

  const args = parseArgs(process.argv)
  const order = String(args.order || '').trim()
  const amount = args.amount
  const email = String(args.email || '').trim().toLowerCase()
  const ttl = args.ttl || '7d'
  const base = String(args.base || process.env.URL || process.env.DEPLOY_PRIME_URL || '').replace(/\/$/, '')

  if (!order || !amount || !email) {
    console.error('Usage: npm run gen:deposit-link -- --order S27-0001 --amount 125 --email foo@bar.com [--ttl 7d] [--base https://sweetery27.com]')
    process.exit(1)
  }
  if (order.length > 64) {
    console.error('--order is too long (max 64 chars)')
    process.exit(1)
  }
  if (!isValidEmail(email)) {
    console.error('--email is not valid')
    process.exit(1)
  }

  const amountNum = Number(amount)
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    console.error('--amount must be a positive number (dollars, e.g. 125 or 125.00)')
    process.exit(1)
  }
  const amountCents = Math.round(amountNum * 100)

  const secret = process.env.DEPOSIT_SIGNING_SECRET
  if (!secret || secret.length < 16) {
    console.error('DEPOSIT_SIGNING_SECRET must be set (>= 16 chars). Add it to .env or the environment.')
    process.exit(1)
  }

  const ttlSeconds = parseTtlToSeconds(ttl)
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const sig = sign({ order, amountCents, emailLower: email, exp, secret })

  const params = new URLSearchParams({
    order,
    amount: amountNum.toFixed(2),
    email,
    exp: String(exp),
    sig,
  })

  const pathPart = `/pay-deposit.html?${params.toString()}`
  const url = base ? `${base}${pathPart}` : pathPart

  console.log(url)
}

main()
