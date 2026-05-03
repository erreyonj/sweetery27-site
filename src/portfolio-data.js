/**
 * portfolio-data.js
 * -----------------
 * ImageKit configuration and image manifest for portfolio.html.
 *
 * SETUP
 * ─────
 * 1. Log in at https://imagekit.io/dashboard → Developer → API Keys
 * 2. Copy your URL Endpoint and Public Key below
 * 3. Upload portfolio images to the `s27portfolio` folder (or set IMAGEKIT_PORTFOLIO_PATH in .env)
 * 4. Optional: edit PORTFOLIO_IMAGES_FALLBACK for offline / non-Netlify previews
 *
 * SECURITY NOTE
 * ─────────────
 * Only the urlEndpoint and publicKey belong here — both are safe to expose
 * in the browser. Your PRIVATE key must stay in .env and never appear in
 * any file that ships to users. See .env for the private key placeholder.
 *
 * LIVE API (Netlify)
 * ──────────────────
 * portfolio.html calls `/.netlify/functions/portfolio-images` on load. On
 * success it replaces PORTFOLIO_IMAGES. If the request fails (e.g. opening
 * the HTML file without `netlify dev`), PORTFOLIO_IMAGES_FALLBACK is used.
 */

// ─── ImageKit public config ──────────────────────────────────────────────────
// Replace YOUR_IMAGEKIT_ID with the ID shown in your ImageKit dashboard URL
// (e.g. https://imagekit.io/dashboard/media-library → the segment after /ik/)
var IMAGEKIT_CONFIG = {
  urlEndpoint: import.meta.env.IMAGEKIT_URL_ENDPOINT,
  publicKey:   import.meta.env.IMAGEKIT_PUBLIC_KEY
};

// ─── Image manifest (scaffold) ───────────────────────────────────────────────
// Each entry maps to one photo card in the grid.
//
// Fields:
//   path      — path inside your ImageKit Media Library (relative to root)
//   title     — display name shown in the card overlay and meta strip
//   category  — must match one of the filter pill data-filter values:
//               'Cakes' | 'Treats' | 'Catering' | 'Custom'
//   tags      — (optional) array of strings; reserved for future ImageKit
//               customMetadata-driven filtering
//
// TIP: If you store `category` in ImageKit customMetadata, a server-side
// script can generate this array automatically from the /v1/files API.

var PORTFOLIO_IMAGES = [
  // ── Cakes ──────────────────────────────────────────────────────────────────
  {
    path:     '/portfolio/cake-tiered.jpg',
    title:    'Tiered Celebration Cake',
    category: 'Cakes',
    tags:     ['tiered', 'celebration']
  },
  {
    path:     '/portfolio/cake-blush.jpg',
    title:    'Blush Layer Cake',
    category: 'Cakes',
    tags:     ['layer', 'blush']
  },
  {
    path:     '/portfolio/cake-mauve.jpg',
    title:    'Mauve Buttercream Cake',
    category: 'Cakes',
    tags:     ['buttercream', 'mauve']
  },
  {
    path:     '/portfolio/cake-kiana.jpg',
    title:    'Signature Chocolate Cake',
    category: 'Cakes',
    tags:     ['chocolate', 'signature']
  },

  // ── Treats & Cookies ───────────────────────────────────────────────────────
  {
    path:     '/portfolio/cookies.jpg',
    title:    'Shortbread Cookies',
    category: 'Treats',
    tags:     ['cookies', 'shortbread']
  },
  {
    path:     '/portfolio/shooters.jpg',
    title:    'Dessert Shooters',
    category: 'Treats',
    tags:     ['shooters', 'mini']
  },
  {
    path:     '/portfolio/poundcake.jpg',
    title:    'Brown Butter Pound Cake',
    category: 'Treats',
    tags:     ['poundcake', 'brown-butter']
  },
  {
    path:     '/portfolio/crispy.jpg',
    title:    'Crispy Rice Treats',
    category: 'Treats',
    tags:     ['crispy', 'rice']
  },

  // ── Catering ───────────────────────────────────────────────────────────────
  {
    path:     '/portfolio/catering-spread.jpg',
    title:    'Catering Dessert Spread',
    category: 'Catering',
    tags:     ['catering', 'spread']
  },
  {
    path:     '/portfolio/catering-table.jpg',
    title:    'Dessert Table Setup',
    category: 'Catering',
    tags:     ['catering', 'table']
  },

  // ── Custom ─────────────────────────────────────────────────────────────────
  {
    path:     '/portfolio/custom-wedding.jpg',
    title:    'Custom Wedding Cake',
    category: 'Custom',
    tags:     ['custom', 'wedding']
  },
  {
    path:     '/portfolio/custom-birthday.jpg',
    title:    'Custom Birthday Cake',
    category: 'Custom',
    tags:     ['custom', 'birthday']
  }
];

// Live copy; portfolio.html may replace this array after fetch from Netlify.
var PORTFOLIO_IMAGES = PORTFOLIO_IMAGES_FALLBACK.slice();
