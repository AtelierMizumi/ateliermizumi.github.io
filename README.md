# minhthuan.dev

My portfolio and engineering blog, with a home page you navigate like a game menu. Built with Astro and served by a Cloudflare Worker.

[![Home page of minhthuan.dev, styled after the Persona 3 Reload menu](docs/images/home.jpg)](https://minhthuan.dev/)

**[Visit the site](https://minhthuan.dev/)**, in Vietnamese, English or Japanese.

The character on the home page is the [P3R Camp Menu](https://github.com/AtelierMizumi/p3r-reload-menu) project, embedded. The [Atelier6K keypad](https://github.com/AtelierMizumi/atelier-keypad) demo at `/atelier-keypad/` is proxied from its own repository, and old `blog.minhthuan.dev` links redirect here.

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
