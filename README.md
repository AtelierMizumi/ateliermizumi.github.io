# Midnight Atelier (`minhthuan.dev`)

Personal portfolio, technical blog, and interactive WebGL2 stage unified as a single **Astro** + **Cloudflare Worker** (`minhthuan-dev`) project.

- **Live site:** https://minhthuan.dev/
- **Spoke project routing:** https://minhthuan.dev/atelier-keypad/ & https://blog.minhthuan.dev/atelier-keypad/ reverse-proxy/pass-through to the standalone `AtelierMizumi/atelier-keypad` GitHub Pages deployment while preserving deep links.

## Structure

- `src/` — Astro pages (`/`, `/projects/`, `/journal/`, `/portfolio/`, `/lounge/`, `/archives/`, `/about/`, `/posts/<slug>/`), layouts, styles, Three.js WebGL2 hero (`src/scripts/hero/gl-astrolabe.ts`), and canonical Markdown posts (`src/content/posts/`).
- `worker/index.ts` & `wrangler.jsonc` — Cloudflare Worker handling domain canonicalization (`www.minhthuan.dev` & non-keypad `blog.minhthuan.dev/*` -> `301` `minhthuan.dev`) and `/atelier-keypad/*` routing.
- `public/` — Self-hosted fonts, post images, and `CNAME` (`blog.minhthuan.dev`, inherited by `atelier-keypad`).
- `docs/` — Blog writing guides (`docs/blog/`) and rebuild specifications (`docs/rebuild/`).
- `tests/` — Vitest unit/contract suite & Playwright E2E specs.

## Commands

```bash
npm ci
npm run dev       # Local Astro dev server
npm run build     # Build static output into dist/
npm test          # Vitest unit, URL, IP-guard, NFR-02 bundle budget, and routing tests
npm run blog:lint -- src/content/posts/<slug>.md
npx playwright test
npx wrangler deploy
```

> **Note on design system tokens:** `src/vendor/atelier-ds/` is synced from `~/Projects/Tools/atelier-ds` via `npm run sync:ds`.
