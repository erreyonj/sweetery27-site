import { IMAGEKIT_CONFIG, PORTFOLIO_IMAGES, type PortfolioImage } from './data/portfolio-data'

const PAGE_SIZE = 8

type PortfolioSection = {
  folder: string
  gridId: string
  emptyId: string
  sentinelId: string
  data: PortfolioImage[]
  page: number
  observer: IntersectionObserver | null
}

const SECTIONS: PortfolioSection[] = [
  { folder: 'cakes', gridId: 'cakesGrid', emptyId: 'cakesEmpty', sentinelId: 'cakesSentinel', data: [], page: 0, observer: null },
  { folder: 'catering', gridId: 'cateringGrid', emptyId: 'cateringEmpty', sentinelId: 'cateringSentinel', data: [], page: 0, observer: null },
]

function isLocalAssetPath(p: string) {
  return typeof p === 'string' && (p.startsWith('./') || p.startsWith('../'))
}

function ikUrl(path: string, w: number, h: number) {
  const base = (IMAGEKIT_CONFIG.urlEndpoint || '').replace(/\/$/, '')
  const p = path.charAt(0) === '/' ? path : '/' + path
  return base + p + '?tr=w-' + w + ',h-' + h + ',q-auto,f-auto,fo-auto'
}

function createPhotoCard(item: PortfolioImage) {
  const card = document.createElement('div')
  card.className = 'photo-card skeleton'

  const wrap = document.createElement('div')
  wrap.className = 'photo-card-img-wrap'

  const img = document.createElement('img')
  img.alt = item.title || ''

  if (isLocalAssetPath(item.path)) {
    img.removeAttribute('srcset')
    img.src = item.path
  } else {
    img.sizes = '(min-width: 900px) 33vw, (min-width: 640px) 50vw, 95vw'
    img.srcset = [
      ikUrl(item.path, 400, 500) + ' 400w',
      ikUrl(item.path, 600, 750) + ' 600w',
      ikUrl(item.path, 900, 1125) + ' 900w',
    ].join(', ')
    img.src = ikUrl(item.path, 600, 750)
  }

  img.addEventListener('load', () => {
    img.classList.add('loaded')
    card.classList.remove('skeleton')
  })
  img.addEventListener('error', () => {
    card.classList.remove('skeleton')
  })

  wrap.appendChild(img)
  card.appendChild(wrap)
  return card
}

function isPortfolioImage(value: unknown): value is PortfolioImage {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return typeof row.path === 'string' && typeof row.title === 'string'
}

function loadNextBatch(section: PortfolioSection) {
  const start = section.page * PAGE_SIZE
  const slice = section.data.slice(start, start + PAGE_SIZE)

  if (slice.length === 0 && section.page === 0) {
    const empty = document.getElementById(section.emptyId)
    if (empty) empty.style.display = 'block'
    if (section.observer) section.observer.disconnect()
    return
  }

  const grid = document.getElementById(section.gridId)
  if (!grid) return
  for (let i = 0; i < slice.length; i++) {
    grid.appendChild(createPhotoCard(slice[i]))
  }
  section.page++

  if (section.page * PAGE_SIZE >= section.data.length) {
    if (section.observer) section.observer.disconnect()
  }
}

function initSectionGrid(section: PortfolioSection) {
  section.page = 0
  if (section.observer) section.observer.disconnect()

  const grid = document.getElementById(section.gridId)
  const empty = document.getElementById(section.emptyId)
  if (!grid) return
  grid.innerHTML = ''
  if (empty) empty.style.display = 'none'

  loadNextBatch(section)

  const sentinel = document.getElementById(section.sentinelId)
  if (!sentinel) return
  section.observer = new IntersectionObserver((entries) => {
    if (entries[0]?.isIntersecting) loadNextBatch(section)
  }, { rootMargin: '300px' })
  section.observer.observe(sentinel)
}

function fallbackForFolder(folder: string) {
  return PORTFOLIO_IMAGES.filter((img) => img.folder === folder)
}

function normalizePortfolioRow(value: unknown): PortfolioImage | null {
  if (!isPortfolioImage(value)) return null
  const row = value as Record<string, unknown>
  return {
    path: String(row.path),
    title: String(row.title),
    category: typeof row.category === 'string' ? row.category : '',
    folder: typeof row.folder === 'string' ? row.folder : '',
    tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
  }
}

async function fetchFolder(folder: string): Promise<PortfolioImage[]> {
  const endpoint = '/.netlify/functions/portfolio-images?folder=' + encodeURIComponent(folder)
  const res = await fetch(endpoint, { method: 'GET' })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const data = await res.json()
  if (!Array.isArray(data)) throw new Error('Unexpected response shape')
  return data.map(normalizePortfolioRow).filter((row): row is PortfolioImage => row !== null)
}

function initAccordions() {
  const headers = document.querySelectorAll<HTMLElement>('.accordion-header')
  headers.forEach((header) => {
    header.addEventListener('click', () => {
      const targetId = header.dataset.target
      const panel = targetId ? document.getElementById(targetId) : null
      if (!panel) return
      const open = panel.classList.toggle('open')
      header.setAttribute('aria-expanded', open ? 'true' : 'false')
      const section = header.closest('.accordion')
      if (section) section.classList.toggle('collapsed', !open)
    })
  })
}

async function bootPortfolioGrids() {
  for (let i = 0; i < SECTIONS.length; i++) {
    const section = SECTIONS[i]
    try {
      const rows = await fetchFolder(section.folder)
      section.data = rows.length > 0 ? rows : fallbackForFolder(section.folder)
    } catch (err) {
      console.warn('Portfolio images API unavailable for "' + section.folder + '", using static fallback.', err)
      section.data = fallbackForFolder(section.folder)
    }
    initSectionGrid(section)
  }
}

initAccordions()
bootPortfolioGrids()
