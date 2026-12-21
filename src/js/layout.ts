import { renderHeader } from './partials/header'
import { renderFooter } from './partials/footer'

const headerMount = document.getElementById('site-header')
if (headerMount) {
  headerMount.outerHTML = renderHeader()

  const mobileMenu = document.getElementById('mobileMenu')
  const toggle = document.querySelector('[data-nav-toggle]')

  function toggleMenu() {
    if (mobileMenu) mobileMenu.classList.toggle('open')
  }

  if (toggle) toggle.addEventListener('click', toggleMenu)
  document.querySelectorAll('[data-nav-close]').forEach((link) => {
    link.addEventListener('click', toggleMenu)
  })
}

const footerMount = document.getElementById('site-footer')
if (footerMount) {
  footerMount.outerHTML = renderFooter()
}
