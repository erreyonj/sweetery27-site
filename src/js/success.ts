/**
 * Success page controller.
 *
 * Reads `type` (drop | deposit) and `session_id` from the URL, fetches
 * /api/get-session for a whitelisted summary, and renders order-aware
 * copy. Falls back gracefully if the session can't be loaded.
 */

export {}

const ENDPOINT = '/api/get-session'

type SessionItem = {
  description?: string
  quantity?: number
  amount_total?: number
  currency?: string
}

type SessionSummary = {
  amount_total?: number
  currency?: string
  customer_email?: string | null
  metadata?: { type?: string }
  items?: SessionItem[]
  message?: string
}

class SessionLoadError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function qs(sel: string, root?: ParentNode) {
  return (root || document).querySelector(sel)
}

function setField(name: string, value: string) {
  const el = qs(`[data-field="${name}"]`)
  if (el) el.textContent = value
}

function show(name: string, visible: boolean) {
  const el = qs(`[data-field="${name}"]`)
  if (el instanceof HTMLElement) el.hidden = !visible
}

function setState(state: string) {
  const card = qs('.success-card')
  if (card instanceof HTMLElement) card.dataset.state = state
}

function formatCurrency(cents: unknown, currency?: string) {
  const c = (currency || 'usd').toUpperCase()
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: c }).format((Number(cents) || 0) / 100)
  } catch {
    return `$${((Number(cents) || 0) / 100).toFixed(2)}`
  }
}

function renderDropCopy() {
  setField('eyebrow', 'Drop order confirmed')
  setField('title', 'Thank you!')
  setField(
    'subtitle',
    "We've got your order locked in. Keep an eye on your inbox for a receipt and pickup details."
  )
  setField('note', 'Pickup: TBD · 12–2 PM · Madison, WI. We\'ll send the exact window closer to the date.')
  show('note', true)
}

function renderDepositCopy() {
  setField('eyebrow', 'Deposit received')
  setField('title', 'Deposit confirmed')
  setField(
    'subtitle',
    "Thanks! We've received your deposit and will follow up shortly with your final quote and next steps."
  )
  setField('note', 'Questions? Just reply to your receipt email — it comes from Sweetery 27 directly.')
  show('note', true)
}

function renderItems(items: SessionItem[]) {
  const ul = qs('[data-field="items"]')
  if (!ul) return
  ul.innerHTML = ''
  items.forEach((item) => {
    const li = document.createElement('li')
    li.className = 'success-item'
    const name = document.createElement('span')
    name.className = 'success-item-name'
    name.textContent = item.description || 'Item'
    const qty = document.createElement('span')
    qty.className = 'success-item-qty'
    qty.textContent = `×${item.quantity || 1}`
    const amount = document.createElement('span')
    amount.className = 'success-item-amount'
    amount.textContent = formatCurrency(item.amount_total, item.currency)
    li.append(name, qty, amount)
    ul.append(li)
  })
}

function renderSummary(session: SessionSummary, type: string) {
  show('summary', true)
  if (session.amount_total) {
    setField('totalAmount', formatCurrency(session.amount_total, session.currency))
    show('total', true)
  }
  if (type === 'drop' && Array.isArray(session.items) && session.items.length) {
    renderItems(session.items)
  }
  if (session.customer_email) {
    setField('email', `Receipt sent to ${session.customer_email}`)
    show('email', true)
  }
}

function readParams() {
  const url = new URL(window.location.href)
  const rawType = url.searchParams.get('type') || ''
  const type = rawType === 'deposit' ? 'deposit' : 'drop'
  const sessionId = url.searchParams.get('session_id') || ''
  return { type, sessionId }
}

async function fetchSession(sessionId: string): Promise<SessionSummary> {
  const res = await fetch(`${ENDPOINT}?session_id=${encodeURIComponent(sessionId)}`, {
    headers: { Accept: 'application/json' },
  })
  const data = await res.json().catch(() => ({})) as SessionSummary
  if (!res.ok) {
    throw new SessionLoadError((data && data.message) || `Failed to load (${res.status})`, res.status)
  }
  return data
}

async function init() {
  const { type, sessionId } = readParams()
  if (type === 'deposit') renderDepositCopy()
  else renderDropCopy()

  if (!sessionId) {
    setState('minimal')
    setField('subtitle', "We've received your payment. Your receipt will arrive by email shortly.")
    return
  }

  try {
    const session = await fetchSession(sessionId)
    const resolvedType = (session.metadata && session.metadata.type) || type
    if (resolvedType === 'deposit') renderDepositCopy()
    else renderDropCopy()
    renderSummary(session, resolvedType)
    setState('loaded')
  } catch (err) {
    console.warn('success page: session load failed', err)
    setState('fallback')
    setField('subtitle', "We've received your payment. Your receipt will arrive by email shortly.")
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
