import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootSrc = path.resolve(__dirname, 'src')

export default defineConfig({
  root: rootSrc,
  // .env lives at the repo root (next to this config), not under src/
  envDir: path.resolve(__dirname),
  publicDir: path.resolve(__dirname, 'public'),
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(rootSrc, 'index.html'),
        about: path.resolve(rootSrc, 'about.html'),
        catering: path.resolve(rootSrc, 'catering.html'),
        farmersMarket: path.resolve(rootSrc, 'farmers-market.html'),
        faq: path.resolve(rootSrc, 'faq.html'),
        form: path.resolve(rootSrc, 'form.html'),
        survey: path.resolve(rootSrc, 'survey.html'),
        portfolio: path.resolve(rootSrc, 'portfolio.html'),
        privacy: path.resolve(rootSrc, 'privacy.html'),
        success: path.resolve(rootSrc, 'success.html'),
        payDeposit: path.resolve(rootSrc, 'pay-deposit.html'),
      },
    },
  },
})
