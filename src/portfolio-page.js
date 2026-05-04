import { IMAGEKIT_CONFIG, PORTFOLIO_IMAGES, replacePortfolioImages } from './portfolio-data.js'

var currentFilter = 'All'
var currentPage = 0
var PAGE_SIZE = 8
var gridObserver = null

function isLocalAssetPath(p) {
  return typeof p === 'string' && (p.startsWith('./') || p.startsWith('../'))
}

function ikUrl(path, w, h) {
  var base = (IMAGEKIT_CONFIG.urlEndpoint || '').replace(/\/$/, '')
  var p = path.charAt(0) === '/' ? path : '/' + path
  return base + p + '?tr=w-' + w + ',h-' + h + ',q-auto,f-auto,fo-auto'
}

function getFilteredImages() {
  if (currentFilter === 'All') return PORTFOLIO_IMAGES
  return PORTFOLIO_IMAGES.filter(function (img) {
    return img.category === currentFilter
  })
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

function loadNextBatch() {
  var data = getFilteredImages()
  var start = currentPage * PAGE_SIZE
  var slice = data.slice(start, start + PAGE_SIZE)

  if (slice.length === 0 && currentPage === 0) {
    document.getElementById('portfolioEmpty').style.display = 'block'
    if (gridObserver) gridObserver.disconnect()
    return
  }

  var grid = document.getElementById('portfolioGrid')
  for (var i = 0; i < slice.length; i++) {
    grid.appendChild(createPhotoCard(slice[i]))
  }
  currentPage++

  if (currentPage * PAGE_SIZE >= data.length) {
    if (gridObserver) gridObserver.disconnect()
  }
}

function initGrid() {
  currentPage = 0
  if (gridObserver) gridObserver.disconnect()

  var grid = document.getElementById('portfolioGrid')
  var empty = document.getElementById('portfolioEmpty')
  grid.innerHTML = ''
  empty.style.display = 'none'

  loadNextBatch()

  var sentinel = document.getElementById('loadSentinel')
  gridObserver = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) loadNextBatch()
  }, { rootMargin: '300px' })
  gridObserver.observe(sentinel)
}

// document.getElementById('filterBar').addEventListener('click', function (e) {
//   var pill = e.target.closest('.filter-pill')
//   if (!pill) return
//   var pills = document.querySelectorAll('.filter-pill')
//   for (var i = 0; i < pills.length; i++) pills[i].classList.remove('active')
//   pill.classList.add('active')
//   currentFilter = pill.dataset.filter
//   initGrid()
// })

function toggleMenu() {
  document.getElementById('mobileMenu').classList.toggle('open')
}
window.toggleMenu = toggleMenu

async function bootPortfolioGrid() {
  var endpoint = '/.netlify/functions/portfolio-images'
  try {
    var res = await fetch(endpoint, { method: 'GET' })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    var data = await res.json()
    if (Array.isArray(data) && data.length > 0) {
      replacePortfolioImages(data)
    }
  } catch (err) {
    console.warn('Portfolio images API unavailable, using static fallback.', err)
  }
  initGrid()
}

bootPortfolioGrid()
