import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY

const sectionsRoot = document.querySelector('.fm-menu-sections')
const sectionSub = document.querySelector('.fm-menu .fm-section-sub')

const SECTION_ORDER = ['Cakes', 'Bars', 'Loaves', 'Cookies', 'Other']

function marketSection(item) {
  const category = String(item.category || '').toLowerCase()
  const yieldUnit = String(item.yield_unit || '').toLowerCase()

  if (category === 'cake') return 'Cakes'
  if (category === 'bars' || yieldUnit.includes('bar')) return 'Bars'
  if (
    category === 'loaf' ||
    /\bloaf\b/.test(yieldUnit) ||
    /\bslice/.test(yieldUnit)
  ) {
    return 'Loaves'
  }
  if (yieldUnit.includes('cookie')) return 'Cookies'
  if (category === 'dough') return 'Cookies'
  return 'Other'
}

function emptyState(message) {
  if (!sectionsRoot) return
  sectionsRoot.innerHTML = ''
  const grid = document.createElement('div')
  grid.className = 'fm-placeholder-grid'
  const card = document.createElement('div')
  card.className = 'fm-menu-card fm-menu-card--empty'
  const body = document.createElement('div')
  body.className = 'fm-menu-card-body'
  const tag = document.createElement('p')
  tag.className = 'fm-placeholder-tag'
  tag.textContent = 'Coming soon'
  const name = document.createElement('p')
  name.className = 'fm-menu-card-title'
  name.textContent = message
  body.append(tag, name)
  card.appendChild(body)
  grid.appendChild(card)
  sectionsRoot.appendChild(grid)
}

function makeCard(item) {
  const card = document.createElement('div')
  card.className = 'fm-menu-card'
  if (item.id) card.dataset.itemId = item.id

  const body = document.createElement('div')
  body.className = 'fm-menu-card-body'

  const title = document.createElement('p')
  title.className = 'fm-menu-card-title'
  title.textContent = item.brand_name || item.name || ''

  body.appendChild(title)
  card.appendChild(body)
  return card
}

function renderItems(items) {
  if (!sectionsRoot) return
  sectionsRoot.innerHTML = ''

  const buckets = Object.fromEntries(SECTION_ORDER.map((label) => [label, []]))
  for (const item of items) {
    buckets[marketSection(item)].push(item)
  }

  for (const label of SECTION_ORDER) {
    const group = buckets[label]
    if (!group.length) continue

    const section = document.createElement('section')
    section.className = 'fm-menu-category'
    section.setAttribute('aria-label', label)

    const heading = document.createElement('h3')
    heading.className = 'fm-menu-category-title'
    heading.textContent = label

    const grid = document.createElement('div')
    grid.className = 'fm-placeholder-grid'
    for (const item of group) {
      grid.appendChild(makeCard(item))
    }

    section.append(heading, grid)
    sectionsRoot.appendChild(section)
  }

  if (sectionSub) {
    sectionSub.textContent =
      'Offerings may change week to week — this list is what we’re planning to bring.'
  }
}

async function loadMarketMenu() {
  if (!sectionsRoot) return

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

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') loadMarketMenu()
})
window.addEventListener('focus', () => {
  loadMarketMenu()
})
