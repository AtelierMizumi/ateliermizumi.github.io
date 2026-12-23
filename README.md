# Midnight Atelier (`minhthuan.dev`)

Personal portfolio, technical blog, and interactive WebGL2 stage unified as a single **Astro** + **Cloudflare Worker** (`minhthuan-dev`) project.

- **Live site:** https://minhthuan.dev/
- **Spoke project routing:** `https://minhthuan.dev/atelier-keypad/` reverse-proxies `https://ateliermizumi.github.io/atelier-keypad/` while preserving deep links. All `https://blog.minhthuan.dev/*` URLs redirect (`301`) to `https://minhthuan.dev/*` (except `/sw.min.js` & `/sw.js`, which serve a self-destructing Service Worker to purge legacy Chirpy caches).

## Structure

- `src/` — Astro pages (`/`, `/projects/`, `/journal/`, `/portfolio/`, `/lounge/`, `/archives/`, `/about/`, `/posts/<slug>/`), layouts, styles, the Makoto stage host (`src/scripts/stage-host.ts`, an iframe of `p3r-menu.minhthuan.dev/?embed=hero`), and canonical Markdown posts (`src/content/posts/`).
- `worker/index.ts` & `wrangler.jsonc` — Cloudflare Worker handling domain canonicalization (`www.minhthuan.dev` & `blog.minhthuan.dev/*` -> `301` `minhthuan.dev`), legacy Service Worker cleanup, and `/atelier-keypad/*` proxying.
- `public/` — Self-hosted fonts and post images (no legacy `CNAME`).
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
