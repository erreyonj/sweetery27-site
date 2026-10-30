import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY

const grid = document.querySelector('.fm-placeholder-grid')
const sectionSub = document.querySelector('.fm-menu .fm-section-sub')

function emptyState(message) {
  if (!grid) return
  grid.innerHTML = ''
  const card = document.createElement('div')
  card.className = 'fm-menu-card fm-menu-card--empty'
  const tag = document.createElement('p')
  tag.className = 'fm-placeholder-tag'
  tag.textContent = 'Coming soon'
  const name = document.createElement('p')
  name.className = 'fm-placeholder-name'
  name.textContent = message
  card.append(tag, name)
  grid.appendChild(card)
}

function renderItems(items) {
  if (!grid) return
  grid.innerHTML = ''
  for (const item of items) {
    const card = document.createElement('div')
    card.className = 'fm-menu-card'
    card.dataset.itemId = item.id

    if (item.flavor_tag) {
      const tag = document.createElement('p')
      tag.className = 'fm-placeholder-tag'
      tag.textContent = item.flavor_tag
      card.appendChild(tag)
    }

    const name = document.createElement('p')
    name.className = 'fm-placeholder-name'
    name.textContent = item.name
    card.appendChild(name)

    grid.appendChild(card)
  }
  if (sectionSub) {
    sectionSub.textContent =
      'Offerings may change week to week — this list is what we’re planning to bring.'
  }
}

async function loadMarketMenu() {
  if (!grid) return

  if (!url || !key) {
    emptyState('Market menu will appear here once connected.')
    return
  }

  try {
    const sb = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data, error } = await sb.rpc('get_public_market_menu')
    if (error) throw error
    const items = Array.isArray(data) ? data : []
    if (items.length === 0) {
      emptyState('Products and flavors will be listed here as they become available.')
      return
    }
    renderItems(items)
  } catch (err) {
    console.error('Market menu load failed', err)
    emptyState('Products and flavors will be listed here as they become available.')
  }
}

loadMarketMenu()
