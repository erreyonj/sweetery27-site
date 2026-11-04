import logoUrl from './assets/Sweetery27-01.png'
import { IMAGEKIT_CONFIG, PORTFOLIO_IMAGES_FALLBACK } from './portfolio-data.js'

const STOPWORDS = new Set([
  'the',
  'with',
  'and',
  'for',
  'of',
  'a',
  'an',
  'or',
  'to',
  'in',
  'on',
  'cup',
  'pie',
])

/** Common category words — alone they don't count as a semantic match. */
const WEAK_TOKENS = new Set([
  'cake',
  'cakes',
  'cookie',
  'cookies',
  'bread',
  'treat',
  'treats',
  'dessert',
  'desserts',
  'butter',
  'cream',
  'cheese',
  'flour',
  'photo',
  'catering',
])

const MIN_TOKEN_LEN = 3
/** Strong-token matches needed (weak-only overlaps are ignored). */
const MIN_SCORE = 1

const FOLDERS = ['cakes', 'catering']

let catalogPromise = null

function isLocalAssetPath(p) {
  return typeof p === 'string' && (p.startsWith('./') || p.startsWith('../'))
}

function ikUrl(path, w, h) {
  const base = (IMAGEKIT_CONFIG.urlEndpoint || '').replace(/\/$/, '')
  if (!base) return null
  const p = path.charAt(0) === '/' ? path : '/' + path
  return `${base}${p}?tr=w-${w},h-${h},q-auto,f-auto,fo-auto`
}

function tokenize(text) {
  if (!text || typeof text !== 'string') return []
  return text
    .toLowerCase()
    .replace(/^mi-/, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= MIN_TOKEN_LEN && !STOPWORDS.has(t))
}

function itemTokens(item) {
  const fromId = tokenize(item.id || '')
  const fromBrand = tokenize(item.brand_name || item.name || '')
  return [...new Set([...fromId, ...fromBrand])]
}

function imageHaystack(image) {
  const parts = [
    image.title || '',
    image.path || '',
    image.folder || '',
    image.category || '',
    ...(Array.isArray(image.tags) ? image.tags : []),
  ]
  return tokenize(parts.join(' '))
}

function scoreMatch(tokens, image) {
  if (!tokens.length) return 0
  const hay = new Set(imageHaystack(image))
  let score = 0
  for (const t of tokens) {
    if (!hay.has(t)) continue
    // Prefer distinctive tokens (names, flavors) over generic category words.
    score += WEAK_TOKENS.has(t) ? 0.25 : 1
  }
  return score
}

async function fetchFolder(folder) {
  const endpoint =
    '/.netlify/functions/portfolio-images?folder=' + encodeURIComponent(folder)
  const res = await fetch(endpoint, { method: 'GET' })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const data = await res.json()
  if (!Array.isArray(data)) throw new Error('Unexpected response shape')
  return data
}

async function loadCatalog() {
  try {
    const results = await Promise.all(
      FOLDERS.map((folder) =>
        fetchFolder(folder).catch(() => null)
      )
    )
    const merged = []
    const seen = new Set()
    for (const rows of results) {
      if (!rows) continue
      for (const row of rows) {
        const key = row.path || ''
        if (!key || seen.has(key)) continue
        seen.add(key)
        merged.push(row)
      }
    }
    if (merged.length > 0) return merged
  } catch (_) {
    /* fall through */
  }
  return PORTFOLIO_IMAGES_FALLBACK.slice()
}

function getCatalog() {
  if (!catalogPromise) catalogPromise = loadCatalog()
  return catalogPromise
}

/**
 * @returns {Promise<{ src: string, isLogo: boolean, isLocal: boolean }>}
 */
export async function resolveMarketPhoto(item) {
  const catalog = await getCatalog()
  const tokens = itemTokens(item)

  let best = null
  let bestScore = 0
  for (const image of catalog) {
    const score = scoreMatch(tokens, image)
    if (score > bestScore) {
      bestScore = score
      best = image
    }
  }

  if (!best || bestScore < MIN_SCORE) {
    return { src: logoUrl, isLogo: true, isLocal: true }
  }

  if (isLocalAssetPath(best.path)) {
    return { src: best.path, isLogo: false, isLocal: true }
  }

  const src = ikUrl(best.path, 600, 450)
  if (!src) {
    return { src: logoUrl, isLogo: true, isLocal: true }
  }
  return { src, isLogo: false, isLocal: false }
}

export { logoUrl }
