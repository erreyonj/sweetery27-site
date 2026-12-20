/**
 * Pay deposit flow.
 *
 * Reads signed URL params (order, amount, email, exp, sig), renders the
 * confirmation card, then on Confirm POSTs them to /api/create-deposit
 * and redirects to the returned Stripe Payment Link.
 */

const ENDPOINT = '/api/create-deposit'

const REQUIRED_PARAMS = ['order', 'amount', 'email', 'exp', 'sig']

function qs(selector, root) {
  return (root || document).querySelector(selector)
}

function setField(name, value) {
  const el = qs(`[data-field="${name}"]`)
  if (el) el.textContent = value
}

function showNote(message) {
  const el = qs('[data-field="note"]')
  if (!el) return
  el.textContent = message
  el.hidden = !message
}

function showError(message) {
  const el = qs('[data-field="error"]')
  if (!el) return
  el.textContent = message || ''
  el.hidden = !message
}

function formatUsd(amountStr) {
  const n = Number(amountStr)
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function formatExp(expStr) {
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp <= 0) return '—'
  const d = new Date(exp * 1000)
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function isExpired(expStr) {
  const exp = Number(expStr)
  if (!Number.isFinite(exp)) return true
  return exp * 1000 < Date.now()
}

function readParams() {
  const url = new URL(window.location.href)
  const params = {}
  for (const key of REQUIRED_PARAMS) {
    const v = url.searchParams.get(key)
    if (v === null || v === '') return { error: `missing_param:${key}` }
    params[key] = v
  }
  const amountNum = Number(params.amount)
  if (!Number.isFinite(amountNum) || amountNum <= 0) return { error: 'bad_amount' }
  return { params }
}

function renderDetails(params) {
  setField('order', params.order)
  setField('amount', formatUsd(params.amount))
  setField('email', params.email)
  setField('exp', formatExp(params.exp))
  const dl = qs('.deposit-details')
  if (dl) dl.dataset.empty = 'false'
}

async function onConfirmClick(event, params) {
  const btn = event.currentTarget
  const label = btn.dataset.label || btn.textContent
  btn.dataset.label = label
  btn.disabled = true
  btn.textContent = 'Starting deposit…'
  showError('')

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.url) {
      const code = data && data.code ? ` (${data.code})` : ''
      throw new Error((data && data.message) || `Deposit could not start${code}.`)
    }
    window.location.assign(data.url)
  } catch (err) {
    console.error('pay-deposit error', err)
    showError(err.message || 'Something went wrong. Please contact Sweetery 27.')
    btn.disabled = false
    btn.textContent = label
  }
}

function init() {
  const { params, error } = readParams()
  const btn = qs('#payDepositBtn')

  if (error) {
    showError('This link is missing required details. Please request a fresh deposit link.')
    showNote(`Reference: ${error}`)
    return
  }

  if (isExpired(params.exp)) {
    renderDetails(params)
    showError('This deposit link has expired. Please request a new link from Sweetery 27.')
    return
  }

  renderDetails(params)

  if (btn) {
    btn.disabled = false
    btn.addEventListener('click', (event) => onConfirmClick(event, params))
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
