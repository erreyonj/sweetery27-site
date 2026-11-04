import { createClient } from '@supabase/supabase-js'
import { resolveMarketPhoto } from './market-photos.js'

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
}

function createCardShell(item) {
  const card = document.createElement('div')
  card.className = 'fm-menu-card'
  if (item?.id) card.dataset.itemId = item.id

  const media = document.createElement('div')
  media.className = 'fm-menu-card-media fm-menu-card-media--logo'

  const body = document.createElement('div')
  body.className = 'fm-menu-card-body'

  const title = document.createElement('p')
  title.className = 'fm-menu-card-title'
  title.textContent = item.brand_name || item.name || ''

  body.appendChild(title)
  card.append(media, body)
  return { card, media, title }
}

async function fillCardPhoto(media, item) {
  const photo = await resolveMarketPhoto(item)
  media.classList.toggle('fm-menu-card-media--logo', photo.isLogo)
  media.classList.toggle('fm-menu-card-media--photo', !photo.isLogo)

  const img = document.createElement('img')
  img.src = photo.src
  img.alt = photo.isLogo ? '' : item.brand_name || item.name || ''
  img.loading = 'lazy'
  img.decoding = 'async'
  if (photo.isLogo) {
    img.className = 'fm-menu-card-logo'
  }
  media.replaceChildren(img)
}

async function renderItems(items) {
  if (!grid) return
  grid.innerHTML = ''

  const shells = items.map((item) => {
    const shell = createCardShell(item)
    grid.appendChild(shell.card)
    return { item, shell }
  })

  await Promise.all(
    shells.map(({ item, shell }) => fillCardPhoto(shell.media, item))
  )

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
    await renderItems(items)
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
