/** Site top nav — active link is set from the current page. */
import logoUrl from '../../assets/brand/Sweetery27-01.png'

type NavItem = {
  href: string
  label: string
  match: string[]
}

const NAV_ITEMS: NavItem[] = [
  { href: 'index.html', label: 'Home', match: ['index.html', ''] },
  { href: 'farmers-market.html', label: 'Farmers Market', match: ['farmers-market.html'] },
  { href: 'catering.html', label: 'Catering', match: ['catering.html'] },
  { href: 'about.html', label: 'About', match: ['about.html'] },
  { href: 'portfolio.html', label: 'Portfolio', match: ['portfolio.html'] },
  { href: 'form.html', label: 'Contact', match: ['form.html'] },
]

function currentPageFile() {
  const path = window.location.pathname.replace(/\/+$/, '')
  const file = path.split('/').pop() || ''
  return file
}

function isActive(item: NavItem, pageFile: string) {
  return item.match.includes(pageFile)
}

export function renderHeader() {
  const pageFile = currentPageFile()

  const desktopLinks = NAV_ITEMS.map((item) => {
    const active = isActive(item, pageFile) ? ' class="active"' : ''
    return `<li><a href="${item.href}"${active}>${item.label}</a></li>`
  }).join('\n      ')

  const mobileLinks = NAV_ITEMS.map((item) => {
    const active = isActive(item, pageFile) ? ' class="active"' : ''
    return `<a href="${item.href}"${active} data-nav-close>${item.label}</a>`
  }).join('\n    ')

  return `
<nav>
  <div class="nav-inner">
    <div class="nav-logo"><a href="index.html"><img src="${logoUrl}" alt="Sweetery 27" /></a></div>
    <ul class="nav-links">
      ${desktopLinks}
    </ul>
    <button class="hamburger" type="button" data-nav-toggle aria-label="Menu">
      <span></span><span></span><span></span>
    </button>
  </div>
  <div class="mobile-menu" id="mobileMenu">
    ${mobileLinks}
  </div>
</nav>`
}
