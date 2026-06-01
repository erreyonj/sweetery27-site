/** Site footer markup — keep in sync with index.html reference. */
export function renderFooter() {
  return `
<footer class="site-footer">
  <div class="footer-cols">
    <div class="footer-brand">
      <div class="footer-logo">Sweetery<span> 27</span></div>
      <p class="footer-tagline">Small-batch cake studio · Madison, WI</p>
    </div>
    <div class="footer-col">
      <p class="footer-col-title">Explore</p>
      <ul class="footer-col-links">
        <li><a href="portfolio.html">Portfolio</a></li>
        <li><a href="custom.html">Custom &amp; catering</a></li>
        <li><a href="about.html">About</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <p class="footer-col-title">Contact</p>
      <ul class="footer-col-links">
        <li><a href="form.html">Get in touch</a></li>
        <li><a href="mailto:sweetery27@gmail.com">sweetery27@gmail.com</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-inner">
    <div class="footer-copy">Sweetery 27 LLC · Madison, WI · © 2026</div>
    <ul class="footer-legal">
      <li><a href="privacy.html">Privacy</a></li>
    </ul>
  </div>
</footer>`;
}
