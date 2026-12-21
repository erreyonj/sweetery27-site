/**
 * Client-side metadata for the current drop menu.
 *
 * Price IDs live ONLY in Netlify env (STRIPE_PRICE_*) and are resolved
 * server-side by netlify/functions/create-checkout.ts. The browser only
 * sees these opaque itemIds, prices (for display + running total), and
 * names, which prevents client-side price tampering.
 */

export type DropItem = {
  itemId: string
  name: string
  price: number
}

export const DROP_ITEMS: DropItem[] = [
  { itemId: 'bb-vanilla', name: 'Brown Butter Vanilla', price: 8 },
  { itemId: 'strawberry-bc', name: 'Strawberry Buttercream', price: 8 },
  { itemId: 'chocolate-mocha', name: 'Chocolate Mocha', price: 9 },
]

export function findItem(itemId: string): DropItem | null {
  return DROP_ITEMS.find((i) => i.itemId === itemId) || null
}
