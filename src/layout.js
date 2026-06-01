import { renderFooter } from './partials/footer.js';

const footerMount = document.getElementById('site-footer');
if (footerMount) {
  footerMount.outerHTML = renderFooter();
}
