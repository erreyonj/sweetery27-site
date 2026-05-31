import { IMAGEKIT_CONFIG, PORTFOLIO_IMAGES } from './portfolio-data.js'

var PAGE_SIZE = 8

var SECTIONS = [
  { folder: 'wedding-cakes', gridId: 'weddingGrid', emptyId: 'weddingEmpty', sentinelId: 'weddingSentinel', data: [], page: 0, observer: null },
  { folder: 'catering', gridId: 'cateringGrid', emptyId: 'cateringEmpty', sentinelId: 'cateringSentinel', data: [], page: 0, observer: null },
]

function isLocalAssetPath(p) {
  return typeof p === 'string' && (p.startsWith('./') || p.startsWith('../'))
}

function ikUrl(path, w, h) {
  var base = (IMAGEKIT_CONFIG.urlEndpoint || '').replace(/\/$/, '')
  var p = path.charAt(0) === '/' ? path : '/' + path
  return base + p + '?tr=w-' + w + ',h-' + h + ',q-auto,f-auto,fo-auto'
}

function createPhotoCard(item) {
  var card = document.createElement('div')
  card.className = 'photo-card skeleton'

  var wrap = document.createElement('div')
  wrap.className = 'photo-card-img-wrap'

  var img = document.createElement('img')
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

  img.addEventListener('load', function () {
    img.classList.add('loaded')
    card.classList.remove('skeleton')
  })
  img.addEventListener('error', function () {
    card.classList.remove('skeleton')
  })

  var overlay = document.createElement('div')
  overlay.className = 'photo-card-overlay'
  overlay.innerHTML =
    '<p class="photo-overlay-title">' + (item.title || '') + '</p>' +
    '<span class="photo-overlay-tag">' + (item.category || '') + '</span>'

  wrap.appendChild(img)
  wrap.appendChild(overlay)

  var meta = document.createElement('div')
  meta.className = 'photo-card-meta'
  meta.innerHTML =
    '<p class="photo-meta-title">' + (item.title || '') + '</p>' +
    '<span class="photo-meta-tag">' + (item.category || '') + '</span>'

  card.appendChild(wrap)
  card.appendChild(meta)
  return card
}

function loadNextBatch(section) {
  var start = section.page * PAGE_SIZE
  var slice = section.data.slice(start, start + PAGE_SIZE)

  if (slice.length === 0 && section.page === 0) {
    var empty = document.getElementById(section.emptyId)
    if (empty) empty.style.display = 'block'
    if (section.observer) section.observer.disconnect()
    return
  }

  var grid = document.getElementById(section.gridId)
  for (var i = 0; i < slice.length; i++) {
    grid.appendChild(createPhotoCard(slice[i]))
  }
  section.page++

  if (section.page * PAGE_SIZE >= section.data.length) {
    if (section.observer) section.observer.disconnect()
  }
}

function initSectionGrid(section) {
  section.page = 0
  if (section.observer) section.observer.disconnect()

  var grid = document.getElementById(section.gridId)
  var empty = document.getElementById(section.emptyId)
  if (!grid) return
  grid.innerHTML = ''
  if (empty) empty.style.display = 'none'

  loadNextBatch(section)

  var sentinel = document.getElementById(section.sentinelId)
  if (!sentinel) return
  section.observer = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) loadNextBatch(section)
  }, { rootMargin: '300px' })
  section.observer.observe(sentinel)
}

function fallbackForFolder(folder) {
  return PORTFOLIO_IMAGES.filter(function (img) {
    return img.folder === folder
  })
}

async function fetchFolder(folder) {
  var endpoint = '/.netlify/functions/portfolio-images?folder=' + encodeURIComponent(folder)
  var res = await fetch(endpoint, { method: 'GET' })
  if (!res.ok) throw new Error('HTTP ' + res.status)
  var data = await res.json()
  if (!Array.isArray(data)) throw new Error('Unexpected response shape')
  return data
}

function initAccordions() {
  var headers = document.querySelectorAll('.accordion-header')
  for (var i = 0; i < headers.length; i++) {
    headers[i].addEventListener('click', function () {
      var panel = document.getElementById(this.dataset.target)
      if (!panel) return
      var open = panel.classList.toggle('open')
      this.setAttribute('aria-expanded', open ? 'true' : 'false')
      var section = this.closest('.accordion')
      if (section) section.classList.toggle('collapsed', !open)
    })
  }
}

function toggleMenu() {
  document.getElementById('mobileMenu').classList.toggle('open')
}
window.toggleMenu = toggleMenu

async function bootPortfolioGrids() {
  for (var i = 0; i < SECTIONS.length; i++) {
    var section = SECTIONS[i]
    try {
      var rows = await fetchFolder(section.folder)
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
