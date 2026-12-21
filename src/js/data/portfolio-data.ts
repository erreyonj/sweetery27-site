/**
 * portfolio-data.ts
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
 * portfolio-page.ts calls `/.netlify/functions/portfolio-images` on load. On
 * success it replaces PORTFOLIO_IMAGES. If the request fails (e.g. opening
 * the HTML file without `netlify dev`), PORTFOLIO_IMAGES_FALLBACK is used.
 */

export type PortfolioImage = {
  path: string
  title: string
  category: string
  folder: string
  tags: string[]
}

export const IMAGEKIT_CONFIG = {
  urlEndpoint: import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT ?? '',
  publicKey: import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY ?? '',
}

export const PORTFOLIO_IMAGES_FALLBACK: PortfolioImage[] = [
  {
    path: './assets/photos/photo-cake-tiered.jpg',
    title: 'Tiered Celebration Cake',
    category: 'Cakes',
    folder: 'cakes',
    tags: ['tiered', 'celebration'],
  },
  {
    path: './assets/photos/photo-cake-blush.jpg',
    title: 'Blush Layer Cake',
    category: 'Cakes',
    folder: 'cakes',
    tags: ['layer', 'blush'],
  },
  {
    path: './assets/photos/photo-cake-mauve.jpg',
    title: 'Mauve Buttercream Cake',
    category: 'Cakes',
    folder: 'cakes',
    tags: ['buttercream', 'mauve'],
  },
  {
    path: './assets/photos/photo-cake-kiana.jpg',
    title: 'Signature Chocolate Cake',
    category: 'Cakes',
    folder: 'cakes',
    tags: ['chocolate', 'signature'],
  },
  {
    path: './assets/photos/photo-cake-slice.jpg',
    title: 'Custom Wedding Cake',
    category: 'Cakes',
    folder: 'cakes',
    tags: ['custom', 'wedding'],
  },
  {
    path: './assets/photos/photo-cookies.jpg',
    title: 'Shortbread Cookies',
    category: 'Treats',
    folder: 'catering',
    tags: ['cookies', 'shortbread'],
  },
  {
    path: './assets/photos/photo-shooters-1.jpg',
    title: 'Dessert Shooters',
    category: 'Treats',
    folder: 'catering',
    tags: ['shooters', 'mini'],
  },
  {
    path: './assets/photos/photo-poundcake.jpg',
    title: 'Brown Butter Pound Cake',
    category: 'Treats',
    folder: 'catering',
    tags: ['poundcake', 'brown-butter'],
  },
  {
    path: './assets/photos/crispy-treats.jpg',
    title: 'Crispy Rice Treats',
    category: 'Treats',
    folder: 'catering',
    tags: ['crispy', 'rice'],
  },
  {
    path: './assets/photos/photo-poundcake-cookies.jpg',
    title: 'Catering Dessert Spread',
    category: 'Catering',
    folder: 'catering',
    tags: ['catering', 'spread'],
  },
  {
    path: './assets/photos/photo-shooters-2.jpg',
    title: 'Dessert Table Setup',
    category: 'Catering',
    folder: 'catering',
    tags: ['catering', 'table'],
  },
]

export let PORTFOLIO_IMAGES: PortfolioImage[] = PORTFOLIO_IMAGES_FALLBACK.slice()

export function replacePortfolioImages(rows: PortfolioImage[]) {
  PORTFOLIO_IMAGES.length = 0
  for (let i = 0; i < rows.length; i++) PORTFOLIO_IMAGES.push(rows[i])
}
