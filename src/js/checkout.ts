/**
 * Drop checkout cart + Stripe Payment Link flow.
 *
 * Wires the qty buttons on the homepage, keeps the sticky order bar
 * updated, and on Checkout click POSTs the cart to /api/create-checkout
 * and redirects the browser to the returned Stripe Payment Link.
 */

import { DROP_ITEMS, findItem } from './data/drop-items'

const CHECKOUT_ENDPOINT = '/api/create-checkout'

const cart: Record<string, number> = Object.fromEntries(DROP_ITEMS.map((item) => [item.itemId, 0]))

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

function totalCents() {
  let cents = 0
  for (const itemId in cart) {
    const qty = cart[itemId]
    if (!qty) continue
    const item = findItem(itemId)
    if (!item) continue
    cents += Math.round(item.price * 100) * qty
  }
  return cents
}

function totalCount() {
  let count = 0
  for (const itemId in cart) count += cart[itemId]
  return count
}

function formatUsd(cents: number) {
  return `$${(cents / 100).toFixed(2)}`
}

function updateOrderBar() {
  const el = document.getElementById('orderCount')
  if (!el) return
  const count = totalCount()
  const cents = totalCents()
  el.textContent = count === 0 ? '0 items · $0.00' : `${count} item${count !== 1 ? 's' : ''} · ${formatUsd(cents)}`
}

function setCardQty(card: Element, qty: number) {
  const span = card.querySelector('.qty span')
  if (span) span.textContent = String(qty)
}

function onQtyClick(event: Event) {
  const target = event.target
  if (!(target instanceof Element)) return
  const btn = target.closest('.qty button')
  if (!(btn instanceof HTMLElement)) return
  const card = btn.closest('.item-card')
  if (!card) return
  const itemId = card.getAttribute('data-item-id')
  if (!itemId || !(itemId in cart)) return
  const delta = btn.dataset.delta === '+1' ? 1 : -1
  cart[itemId] = Math.max(0, Math.min(99, cart[itemId] + delta))
  setCardQty(card, cart[itemId])
  updateOrderBar()
}

function payloadItems() {
  const items: { itemId: string; qty: number }[] = []
  for (const itemId in cart) {
    if (cart[itemId] > 0) items.push({ itemId, qty: cart[itemId] })
  }
  return items
}

function setCheckoutState(btn: HTMLButtonElement | null, state: 'loading' | 'idle') {
  if (!btn) return
  if (state === 'loading') {
    btn.dataset.label = btn.dataset.label || btn.textContent || ''
    btn.disabled = true
    btn.textContent = 'Starting checkout…'
  } else if (state === 'idle') {
    btn.disabled = false
    if (btn.dataset.label) btn.textContent = btn.dataset.label
  }
}

function showError(message: string) {
  const el = document.getElementById('orderError')
  if (!el) {
    alert(message)
    return
  }
  el.textContent = message
  el.hidden = false
}

function clearError() {
  const el = document.getElementById('orderError')
  if (el) {
    el.textContent = ''
    el.hidden = true
  }
}

async function onCheckoutClick(event: Event) {
  const btn = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null
  const items = payloadItems()
  clearError()
  if (items.length === 0) {
    showError('Add at least one item to your order before checking out.')
    return
  }
  setCheckoutState(btn, 'loading')
  try {
    const res = await fetch(CHECKOUT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    })
    const data = await res.json().catch(() => ({})) as { url?: string; code?: string; message?: string }
    if (!res.ok || !data.url) {
      const code = data && data.code ? ` (${data.code})` : ''
      throw new Error((data && data.message) || `Checkout failed${code}`)
    }
    window.location.assign(data.url)
  } catch (err) {
    console.error('checkout error', err)
    showError(errorMessage(err, 'Something went wrong. Please try again.'))
    setCheckoutState(btn, 'idle')
  }
}

function init() {
  const grid = document.querySelector('.item-grid')
  if (grid) grid.addEventListener('click', onQtyClick)

  const checkoutBtn = document.getElementById('checkoutBtn')
  if (checkoutBtn) checkoutBtn.addEventListener('click', onCheckoutClick)

  updateOrderBar()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
