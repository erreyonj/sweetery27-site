/**
 * portfolio-data.js
 * -----------------
 * ImageKit configuration and image manifest for portfolio.html.
 *
 * SETUP
 * ─────
 * 1. Log in at https://imagekit.io/dashboard → Developer → API Keys
 * 2. Add to .env: VITE_IMAGEKIT_URL_ENDPOINT, VITE_IMAGEKIT_PUBLIC_KEY
 * 3. Upload portfolio images to your ImageKit folder; set IMAGEKIT_PORTFOLIO_PATH in Netlify / .env for the function
 * 4. Optional: edit PORTFOLIO_IMAGES_FALLBACK for offline / non-Netlify previews
 *
 * SECURITY NOTE
 * ─────────────
 * Only the urlEndpoint and publicKey belong here — both are safe to expose
 * in the browser. Your PRIVATE key must stay in .env and never appear in
 * any file that ships to users.
 *
 * LIVE API (Netlify)
 * ──────────────────
 * portfolio-page.js calls `/.netlify/functions/portfolio-images` on load. On
 * success it replaces PORTFOLIO_IMAGES. If the request fails (e.g. opening
 * the HTML file without `netlify dev`), PORTFOLIO_IMAGES_FALLBACK is used.
 */

export const IMAGEKIT_CONFIG = {
  urlEndpoint: import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT ?? '',
  publicKey: import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY ?? '',
}

export const PORTFOLIO_IMAGES_FALLBACK = [
  {
    path: './photo-cake-tiered.jpg',
    title: 'Tiered Celebration Cake',
    category: 'Cakes',
    tags: ['tiered', 'celebration'],
  },
  {
    path: './photo-cake-blush.jpg',
    title: 'Blush Layer Cake',
    category: 'Cakes',
    tags: ['layer', 'blush'],
  },
  {
    path: './photo-cake-mauve.jpg',
    title: 'Mauve Buttercream Cake',
    category: 'Cakes',
    tags: ['buttercream', 'mauve'],
  },
  {
    path: './photo-cake-kiana.jpg',
    title: 'Signature Chocolate Cake',
    category: 'Cakes',
    tags: ['chocolate', 'signature'],
  },
  {
    path: './photo-cookies.jpg',
    title: 'Shortbread Cookies',
    category: 'Treats',
    tags: ['cookies', 'shortbread'],
  },
  {
    path: './photo-shooters-1.jpg',
    title: 'Dessert Shooters',
    category: 'Treats',
    tags: ['shooters', 'mini'],
  },
  {
    path: './photo-poundcake.jpg',
    title: 'Brown Butter Pound Cake',
    category: 'Treats',
    tags: ['poundcake', 'brown-butter'],
  },
  {
    path: './photo-crispy.jpg',
    title: 'Crispy Rice Treats',
    category: 'Treats',
    tags: ['crispy', 'rice'],
  },
  {
    path: './photo-poundcake-cookies.jpg',
    title: 'Catering Dessert Spread',
    category: 'Catering',
    tags: ['catering', 'spread'],
  },
  {
    path: './photo-shooters-2.jpg',
    title: 'Dessert Table Setup',
    category: 'Catering',
    tags: ['catering', 'table'],
  },
  {
    path: './photo-cake-slice.jpg',
    title: 'Custom Wedding Cake',
    category: 'Custom',
    tags: ['custom', 'wedding'],
  },
  {
    path: './photo-cake-tiered.jpg',
    title: 'Custom Birthday Cake',
    category: 'Custom',
    tags: ['custom', 'birthday'],
  },
]

export let PORTFOLIO_IMAGES = PORTFOLIO_IMAGES_FALLBACK.slice()

export function replacePortfolioImages(rows) {
  PORTFOLIO_IMAGES.length = 0
  for (var i = 0; i < rows.length; i++) PORTFOLIO_IMAGES.push(rows[i])
}
