/**
 * Pay deposit flow.
 *
 * Reads signed URL params (order, amount, email, exp, sig), renders the
 * confirmation card, then on Confirm POSTs them to /api/create-deposit
 * and redirects to the returned Stripe Payment Link.
 */

export {}

const ENDPOINT = '/api/create-deposit'

const REQUIRED_PARAMS = ['order', 'amount', 'email', 'exp', 'sig'] as const
type DepositParam = (typeof REQUIRED_PARAMS)[number]
type DepositParams = Record<DepositParam, string>

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

function qs(selector: string, root?: ParentNode) {
  return (root || document).querySelector(selector)
}

function setField(name: string, value: string) {
  const el = qs(`[data-field="${name}"]`)
  if (el) el.textContent = value
}

function showNote(message: string) {
  const el = qs('[data-field="note"]')
  if (!(el instanceof HTMLElement)) return
  el.textContent = message
  el.hidden = !message
}

function showError(message: string) {
  const el = qs('[data-field="error"]')
  if (!(el instanceof HTMLElement)) return
  el.textContent = message || ''
  el.hidden = !message
}

function formatUsd(amountStr: string) {
  const n = Number(amountStr)
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function formatExp(expStr: string) {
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

function isExpired(expStr: string) {
  const exp = Number(expStr)
  if (!Number.isFinite(exp)) return true
  return exp * 1000 < Date.now()
}

function readParams(): { params: DepositParams; error?: undefined } | { params?: undefined; error: string } {
  const url = new URL(window.location.href)
  const params = {} as DepositParams
  for (const key of REQUIRED_PARAMS) {
    const v = url.searchParams.get(key)
    if (v === null || v === '') return { error: `missing_param:${key}` }
    params[key] = v
  }
  const amountNum = Number(params.amount)
  if (!Number.isFinite(amountNum) || amountNum <= 0) return { error: 'bad_amount' }
  return { params }
}

function renderDetails(params: DepositParams) {
  setField('order', params.order)
  setField('amount', formatUsd(params.amount))
  setField('email', params.email)
  setField('exp', formatExp(params.exp))
  const dl = qs('.deposit-details')
  if (dl instanceof HTMLElement) dl.dataset.empty = 'false'
}

async function onConfirmClick(event: Event, params: DepositParams) {
  const btn = event.currentTarget
  if (!(btn instanceof HTMLButtonElement)) return
  const label = btn.dataset.label || btn.textContent || ''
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
    const data = await res.json().catch(() => ({})) as { url?: string; code?: string; message?: string }
    if (!res.ok || !data.url) {
      const code = data && data.code ? ` (${data.code})` : ''
      throw new Error((data && data.message) || `Deposit could not start${code}.`)
    }
    window.location.assign(data.url)
  } catch (err) {
    console.error('pay-deposit error', err)
    showError(errorMessage(err, 'Something went wrong. Please contact Sweetery 27.'))
    btn.disabled = false
    btn.textContent = label
  }
}

function init() {
  const { params, error } = readParams()
  const btn = qs('#payDepositBtn')

  if (error || !params) {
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

  if (btn instanceof HTMLButtonElement) {
    btn.disabled = false
    btn.addEventListener('click', (event) => onConfirmClick(event, params))
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
