# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Public website for Sweetery 27, a bakery. The sibling repo `s27-ops` is the internal menu and costing app; both share one Supabase project.

## Commands

```sh
npm run dev          # Vite only: pages work, /api/* functions do not
npm run typecheck    # browser code (tsconfig.json), then functions and scripts (tsconfig.node.json)
npm run build        # typecheck + vite build into dist/; this is what Netlify runs
npm run gen:deposit-link -- --order S27-0001 --amount 125 --email foo@bar.com [--ttl 7d] [--base https://sweetery27.com]
```

There is no test suite or linter. To exercise the functions locally, use `netlify dev` (port 8888); the Netlify CLI is not a project dependency. Copy `.env.example` to `.env` first. The example omits `VITE_IMAGEKIT_URL_ENDPOINT` and `VITE_IMAGEKIT_PUBLIC_KEY`, which `src/js/data/portfolio-data.ts` reads.

`node_modules/.package-lock.json` is tracked despite `.gitignore`, so every install shows it as modified. Leave it out of commits.

## Architecture

A multi-page static site in plain HTML, CSS and TypeScript, with Netlify Functions as the backend.

- **Pages.** The Vite root is `src/`, while `.env`, `public/` and `dist/` are at the repo root. Each page is an HTML file plus `src/styles/<page>.css`, on top of `global.css`, which holds the design tokens. A new page must be added to `rollupOptions.input` in `vite.config.ts`, or it is missing from the build.
- **Shared layout.** `src/js/layout.ts` replaces `#site-header` and `#site-footer` with the partials in `src/js/partials/`. Nav links live in `partials/header.ts`.
- **Functions.** `netlify.toml` maps `/api/*` to `netlify/functions/*`. They share `_lib/http.ts` for responses, method and env checks. Relative imports there need a `.js` extension (NodeNext); browser code imports without one.
- **Redirects.** Short URLs such as `/deposit` and `/custom` are also in `netlify.toml`, so they don't work under `npm run dev`.

### Payments (Stripe)

Both flows create a single-use Payment Link and return to `success.html`, which loads a whitelisted summary from `get-session`.

- **Drop orders:** the browser sends only item ids and quantities to `create-checkout`, which looks up `STRIPE_PRICE_*` env vars. An item must match in `src/js/data/drop-items.ts` (display price), `ITEM_PRICE_ENV` in `create-checkout.ts`, and the env. No page currently loads `src/js/checkout.ts`, so this flow is not reachable from the site.
- **Deposits:** staff generate an HMAC-signed link with `gen:deposit-link`; `pay-deposit.html` posts its parameters to `create-deposit`, which verifies them. The signing code exists twice, in `scripts/gen-deposit-link.ts` and `netlify/functions/_lib/deposit-signing.ts`, and the payload format must stay identical.

### Other data sources

- **Farmers market menu:** `farmers-market.ts` calls the Supabase RPC `get_public_market_menu`, whose data is managed in `s27-ops`. Other tables are private through RLS.
- **Portfolio:** the `portfolio-images` function lists ImageKit folders; the page falls back to `PORTFOLIO_IMAGES_FALLBACK` if it fails.
- **Survey:** questions are defined in `src/js/data/survey-questions.ts` and submitted to Netlify Forms. Every question `id` also needs a field in the hidden form in `survey.html`, or Netlify drops that answer.
