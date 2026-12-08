# Midnight Atelier site rebuild: master plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Jekyll Chirpy blog with one Astro site (blog + projects + portfolio + music lounge) in the Midnight Atelier design, with a slot for a site-wide character layer that is added later.

**Architecture:** One static Astro site in `site-next/`. Content (MDX collections) is plain HTML; one persisted client-only "stage" (plain three.js) and one persisted `<audio>` live across routes through `ClientRouter`. The character is an overlay layer with per-route zones, so the site is complete without it.

**Tech Stack:** Astro (`ClientRouter`, content collections, MDX), plain three.js (0.180), CSS/WAAPI (GSAP Core only if 2D/3D timelines need one clock), Pagefind, Cloudflare Workers + static assets, `atelier-ds` (vendored `dist/`).

**Spec:** `2026-11-18-midnight-atelier-design-formula.md` (blog hub), `~/Projects/Tools/atelier-ds/DESIGN.md` (site-wide rules), `../hero/2026-11-19-hero-overlay-later-plan.md` (stage contract), `inherited/codex-lab/docs/blog-integration.md` (Astro integration notes).

## Global Constraints

- Never publish third-party art (Atlus models, Azur Lane/Live2D, video frames, ripped textures). Only original or licensed assets ship. `Alicia.vrm`/`Twist.vrm` are lab-only.
- No commit without the user asking; never push; never on `main`/`master`. Work on branch `rebuild/midnight-atelier`.
- Chirpy stays live until cutover parity (Task S6). Do not touch `editorial/*` branches.
- URL contract (must hold at cutover): `/posts/<slug>/`, `/feed.xml`, `/sitemap.xml`, `/archives/`, `/tags/<tag>/`, `CNAME`; `/categories/*` redirects to Archive.
- Content budget: article LCP < 2.0 s on Lighthouse mobile, independent of the character. The character layer loads after LCP with its own budget (set in S2 from measurements).
- Palette/type/motion tokens come from `atelier-ds`; no new colors. Red is the only accent. Display text is never letter-split.
- UI language Vietnamese; menu labels English uppercase; every post declares `lang`.
- Reduced motion and low-power: static poster, no ambient loops; a pause control for the water loop.

## Review Focus

- Navigating 20+ times with `ClientRouter` must not exhaust WebGL contexts (canvas dies silently).
- Persisted CSS animations restart on swap (the clock intro must not replay on later navigations).
- Deep link to a post (no JS, no WebGL, slow network) must read fully before the stage loads.
- Post with a future date still renders (`future: true` behavior must survive the port).
- Old URLs (`/categories/<x>/`, tag pages) return a redirect or page, not a 404.
- Audio never auto-plays and keeps position across routes; Back after pause stays paused.

## Supersedes (this plan wins over the listed text)

| Doc | Old rule | New rule |
|---|---|---|
| Design formula rule 10, §9, §10 | Reading pages: 0 KB 3D JS, no canvas | Reading pages stay calm; the character may dock small, loaded after LCP (Q11, Q27). Content LCP budget unchanged. |
| Slice spec (2026-11-16) route table | Post route has no 3D; stack lists R3F + GSAP | Plain three + CSS/WAAPI; stage persists on all routes if S0 passes. |
| Hero-overlay plan §2 | Character only in left half of home; menu items `0..5` = Projects, Journal, Archive, Tags, About, Contact | Per-route zones (Q29); items `0..5` = JOURNAL, PROJECTS, PORTFOLIO, LOUNGE, ARCHIVE, CONTACT. Update the prototype's item map when porting. |
| Domain design (2026-11-09) | Host Cloudflare Pages; apex = `terminal-portfolio` | Workers static assets; apex redirects to the one site; `terminal-portfolio` becomes a project (Q2, Q3). |
| `atelier-ds/DESIGN.md` (other repo, not edited here) | Same rule 10 / page types | Conflict recorded here; amend there when the design is confirmed. |

Dated amendment notes were appended to the in-repo docs above on 2026-11-19.

## Accepted, provisional (grill 2026-11-19)

The user accepted the proposals without judging each in the abstract ("I don't know how it will look"). Revisit triggers: the S0 spike result (Q3, Q4, Q11, Q27) and the S2 visual gate (Q6, Q8, Q26, Q29).

| # | Decision |
|---|---|
| Q1 | Audience: devs/recruiters first; fans second. Home performs, content pages stay calm. |
| Q2 | One site. `terminal-portfolio` becomes a project/easter egg (`terminal.minhthuan.dev`). Canonical stays `blog.minhthuan.dev` for v1; apex redirects to it; revisit canonical after stabilisation. |
| Q3 | Host on Cloudflare Workers + static assets (not Pages). Needs the user to refresh the wrangler token. Update the 2026-11-09 domain design. |
| Q4 | Astro + `ClientRouter` + plain three + CSS/WAAPI; `EventTarget` bus; GSAP Core only if needed; spike first. |
| Q5 | Cutover when: 14 posts, feed, sitemap, tags, Portfolio, home menu. Projects and Lounge may follow. |
| Q6 | Menu (6): JOURNAL, PROJECTS, PORTFOLIO, LOUNGE, ARCHIVE, CONTACT. Tags are filters. About merges into Portfolio. |
| Q7 | Portfolio = one specs sheet (role, stack, 3-4 highlights, CV). Projects = case studies. |
| Q8 | **Revised 2026-11-19:** the P3R menu opens as an overlay on top of the current page (the page behind becomes the gradient-mapped water). Esc or a Menu button opens it; Back closes it. Accepted by the user. |
| Q9 | UI Vietnamese, section names English, per-post `lang`. |
| Q10 | **Revised 2026-11-19:** the clock loading screen plays on **every full page load** (consistency), never on client-side navigations (those use the ≤ 400 ms slash). Decided 2026-11-19: full length (about 3.5 s, skippable) on `/`, short (about 1 s, content already in the DOM beneath it, skippable) on other routes. |
| Q11 | **Revised 2026-11-19 (experience first):** reading page keeps a readable text plate (single column ≤ 70ch, sticky TOC, fixed components), but the whole page frame (tilted title, water, cursor, section colour, drifting particles) carries the P3R language. Design-formula rule 10 changes from "0 KB 3D" to "readable body, P3R frame". |
| Q12 | Port 14 posts as Markdown; new posts MDX with only the Q11 components. |
| Q13 | Keep `_drafts/`, `docs/editorial/`, publication plan; keep `future: true`. **Deviation found in S1:** `editorial_status` is metadata only and never gates publishing, because the `draft-review` post (window manager) is live on Chirpy today. Only an explicit `draft: true` hides a post. Needs the user's OK. |
| Q14 | Drop categories; keep tags + optional `series`. |
| Q15 | RSS, reading time, copy-code, related posts, Pagefind. No comments, no view counts. |
| Q16 | Project template: problem → approach → result → measures → links, one 16:9 media. |
| Q17 | **Personal, attractive projects only; no school assignments.** Proposed first six (user may swap): `mizu-l2d`, `KotobaFlow`, `RiceBoot`, `Atelier6K` keypad, `mizu-fetch`, `miraigo`. |
| Q18 | Hand-written MDX collection; stars/commit date at build time only. |
| Q19 | **Revised 2026-11-19:** selecting a project changes its own frame and representative colour (like the party portraits in the P3R menu) plus a short looped preview; no per-project 3D. |
| Q20 | CV PDF download (file supplied by the user); no buzzword timeline; contact from site config. |
| Q21 | Self-hosted tracks the user has rights to + curated external links. **Open:** which tracks exist. |
| Q22 | One persisted `<audio>`, mini player in HUD, off by default. |
| Q23 | `AnalyserNode` drives light bubbles; character may take a listening pose; off under reduced motion. |
| Q24 | v1 Lounge = music only; leave slots. |
| Q25 | **Revised 2026-11-19:** UI sounds (tick, bloop, thud, loading ticks, bubble pops) are part of the core experience (slice E6), synthesised with Web Audio, off by default, each with a visual twin. |
| Q26 | **Revised 2026-11-19:** each menu section has its own scene recipe (background, props and particles drawn by us, framing, representative colour, sound cue), not just a tint. See `2026-11-19-roadmap-for-approval.md` section B. |
| Q27 | Character on every page, sized per page type (home hero / mid on Projects, Lounge, Portfolio / small dock on reading pages), loaded after LCP. Reading pages keep the P3R frame (see Q11). |
| Q28 | Site fully usable without the character; <760 px and low-power/reduced-motion get a small static poster; 5-person phone test before cutover (≥ 4/5 find a post in 5 s). |
| Q29 | Global stage; each route declares a zone (`data-stage-zone`); events `menu:select/confirm/back`, `hero:ready`, new `page:enter {type}`; placeholders until the character exists. |
| Q30 | Vendor `atelier-ds/dist` into the repo with a sync script; reuse `home-motion.html` as the home base. |
| Q31 | Character identity is undecided; first an original abstract character with clear rights. Never Atlus/Azur Lane. Not blocking. **Updated 2026-11-19:** the author rigs and animates the character by hand; Claude delivers the menu to `2026-11-19-menu-output-standard.md` plus a socket (events, zones, material contract, proxy mannequin, tuning panel). |

## Target to reach (S2 acceptance), from the user's reference screenshot (2026-11-19)

The state we reached before the rebuild: the home hero of the private prototype (`Experiments/atelier-hero-l2d/hero2.html` with the `atelier-ds` `ambient` module). S2 reproduces everything except the character, which stays a placeholder until the overlay layer:

- Full-bleed scene: blue water gradient with caustics and bubbles; a white layer on the left with the giant vertical name `MINH THUAN`; the character zone left of centre (post-processed in 5 flat tones, thin ink lines, hard cast shadow, rim light).
- Menu on the right: six words tilted -9° in the cascade, each with its tint; the selected word on a white slanted wedge with a pink edge and a red cursor; a description line bottom-right (e.g. "Mình là ai" with its path) plus the three round prompts (Chọn / Mở / Về).
- HUD top-right: round clock, date (`11/18 WED`), time and "Midnight Atelier", with a red underline.
- Count box top-left ("14 bài", "journal · 4 dự án"; real counts from content).
- Utility bottom-left: "Xem lại loading" (replay) and "Dừng nước" (pause water).
- The screenshot also shows live tuning sliders for the ambient parameters (`t1..t4`, `light`, lines, `rim`, `caus`, `shadow`, `scale`, `tilt`) with a "Copy cfg" button. Keep that as a dev-only panel, not shipped.
- Differences to decide, not copy: the menu labels (the screenshot has PROJECTS, JOURNAL, ARCHIVE, TAGS, ABOUT, CONTACT; the plan has JOURNAL, PROJECTS, PORTFOLIO, LOUNGE, ARCHIVE, CONTACT), and the character itself (the one in the screenshot is third-party art and never ships; Q31).
- Loading screen: plays on every full load. Decided: full-length (about 3.5 s, skippable) on `/`, and a short version (about 1 s, content already in the DOM beneath it, skippable) on other routes so reading is not delayed.

## File structure (`site-next/`)

- `astro.config.mjs`, `wrangler.jsonc`, `package.json`: build and deploy.
- `src/content.config.ts`: collections `posts`, `projects` (schema maps Chirpy front matter 1:1).
- `src/layouts/Base.astro`: shell, `ClientRouter`, persisted stage + audio, HUD.
- `src/stage/stage.ts`: `Stage` class (mount, dispose, `setZone`, event bus). `src/stage/bus.ts`: typed `EventTarget` wrapper.
- `src/pages/`: `index.astro`, `posts/[slug].astro`, `projects/[slug].astro`, `portfolio.astro`, `lounge.astro`, `archives.astro`, `contact.astro`, `tags/[tag].astro`, `feed.xml.ts`, `categories/[...path].astro` (redirects).
- `src/vendor/atelier-ds/`: synced `dist/`. `scripts/sync-ds.mjs`: copies it.
- `tests/`: unit (`vitest`) and browser (`playwright`) tests; start by porting `inherited/codex-lab/tests/*`.

## Slice roadmap

| Slice | Delivers | Plan |
|---|---|---|
| S0 | Spike: persisted canvas + audio across 5 routes, measured | below |
| S1 | Scaffold, `atelier-ds` vendor, content port of 14 posts with URL contract | below |
| S1.5 | **Visual gate (open design branch, not yet grilled):** wireframes per section at 1440 and 390. Each gives the section's one job, its signature moment, its stage zone, and the transition out of the menu. Review with the user before S2. Method: design formula §13, Figma file `unBLMMIUw8vyLkGQ5ToYHR`. **Drafted 2026-11-19:** structure in `2026-11-19-section-structure.md`, desktop wireframes in `../prototypes/section-wireframes.html` (headless Chrome render checked; mobile 390 not drawn yet). Finding: long labels (PORTFOLIO, PROJECTS) still graze the content edge at 1440 even after scaling the title by length, so the title needs a width clamp tied to the white layer. | own plan |
| S2 (superseded by E1-E5 in the experience roadmap) | Home: menu, clock intro (first visit), water, stage with placeholder zones. Includes a check that the new labels (PORTFOLIO, LOUNGE) fit the menu zone at 1440 and 390 with the cascade offsets (0, .9, .25, 1.3, .55, 1.6 em). | own plan |
| S3 | Reading pages, Archive/Tags, RSS, Pagefind, character dock placeholder | own plan |
| S4 | Projects + Portfolio (+CV) | own plan |
| S5 | Lounge: player, visualizer, listening pose slot | own plan |
| S6 | Cutover to Workers, redirects, 5-person phone test, Lighthouse evidence | own plan |

## S0 result (2026-11-19, `evidence/2026-11-19-spike.md`)

Gate passed: 10/10 tests (also confirmed in real Chrome on a real GPU), 40 navigations with no context leak in both `persist` and `recreate`, the persisted canvas verified as the same element, a negative control observed RED, audio persisted, intro fixed to once per session, and 19 KB JS before `load` on an article with or without the stage. Ran on Astro 7.4.13 and three 0.187 (`astro preview --outDir` unsupported; use a static server). **Decision: `persist` primary, `recreate` fallback.** Compatibility note for S2: the hero prototype is pinned to three 0.180 and three-vrm 3.5.5; verify three-vrm against the chosen three version before the port. Limits: software GL, torus-knot stand-in, no Lighthouse or real-device numbers.

## S1 result (2026-11-19, `site-next/`, uncommitted until the user approves)

18/18 tests (`npm test`, also under `TZ=UTC`, from a fresh state with the generated paths deleted): `sync-ds` (refuses a dirty source), post port (14 posts under Chirpy slugs, `{: .prompt-x }` kept as `<!-- prompt: x -->`, 6 images), `isPublished` (a future-dated post stays published), dates in `Asia/Ho_Chi_Minh`, and the URL contract on the built `dist/`: 14 posts, Atom feed, `/sitemap.xml`, tags, `/about/`, `/categories/*` redirects, `CNAME`, images. Decisions: content under `site-next/src/content` is **generated** from `_posts/` and `_tabs/` by `prebuild` and gitignored, so `_posts/` stays the single source until cutover, when the source flips into `site-next/`; the lockfile is tracked (`!site-next/package-lock.json`); the feed is **Atom with `<id>` = post URL and 5 entries**, matching the live jekyll-feed so readers do not see old posts as new. Known limits: the archive ignores `?c=` (S3), callouts are still a comment marker (S3), no `astro check` type-check yet, and `astro build` does not type-check the `.ts`.

Cutover checklist additions (S6): compare the new `/feed.xml` against the live one entry by entry (ids, `published`); confirm the `/sitemap.xml` URL set equals the live one; run the 5-person phone test.

## S0 tasks: spike (throwaway code in `site-next/spike/`, results recorded in `docs/rebuild/evidence/`)

### Task 0.1: Persist test harness

**Files:**
- Create: `site-next/spike/` (Astro project: 5 routes `/`, `/projects`, `/lounge`, `/posts/a`, `/archives`), `spike/src/stage.ts`, `spike/tests/persist.spec.ts`

**Interfaces:**
- Produces: `class Stage { mount(el: HTMLElement): void; dispose(): void; readonly contextAlive: boolean }`; `window.__stageCount: number` (live stages).

- [ ] **Step 1: Write the failing test** `persist.spec.ts`: visit `/`, click through the 5 routes 20 times via links; assert `await page.evaluate(() => window.__stageCount) === 1`, `contextAlive === true`, and `console` has no `Too many active WebGL contexts`.
- [ ] **Step 2: Run** `npx playwright test persist` Expected: FAIL (`Stage` not defined).
- [ ] **Step 3: Implement** `Stage` with one `WebGLRenderer`; layout wraps it in an element with `transition:persist="stage"`; on `astro:before-swap` do not dispose (persist case).
- [ ] **Step 4: Run** the test. Expected: PASS. Record result.
- [ ] **Step 5: Add the fallback variant**: second test with `persist` removed and dispose on `astro:before-swap` (`cancelAnimationFrame`, `renderer.dispose()`, `forceContextLoss()`); same assertions. Record which variant is stable.

### Task 0.2: Animation replay and audio

**Files:** Modify `spike/src/layouts/Base.astro`; Test: `spike/tests/audio-anim.spec.ts`

- [ ] **Step 1: Write failing tests**: (a) a CSS intro animation element with `data-intro`; after navigating 3 routes, `getAnimations()` count for it is 0 (must not replay); (b) `<audio transition:persist="audio">` keeps `currentTime` increasing across routes and `paused` stays true after Back.
- [ ] **Step 2: Run** and observe FAIL/PASS honestly. If (a) replays, implement intro with a `sessionStorage` flag so it runs once.
- [ ] **Step 3: Run** both tests; Expected: PASS.

### Task 0.3: Measure and decide

- [ ] **Step 1: Run** the Lighthouse script ported from `inherited/codex-lab/scripts/measure-lighthouse.mjs` on `/posts/a` with the stage lazy-loaded and without it, 3 cold runs each (mobile).
- [ ] **Step 2: Write** `docs/rebuild/evidence/2026-11-19-spike.md` with numbers (LCP, INP, JS bytes, context survival) and the decision: `persist` or `dispose-and-recreate`.
- [ ] **Step 3: Gate**: if LCP of the article exceeds 2.0 s with the stage lazy-loaded, change Q27 to "no stage on article pages" and stop for user review.

## S1 tasks: scaffold and content port

### Task 1.1: Project scaffold and design system vendor

**Files:**
- Create: `site-next/package.json`, `astro.config.mjs`, `wrangler.jsonc`, `scripts/sync-ds.mjs`, `src/layouts/Base.astro`, `tests/sync-ds.test.ts`

**Interfaces:**
- Produces: `npm run sync:ds` (copies `~/Projects/Tools/atelier-ds/dist` to `src/vendor/atelier-ds/`, writes `VERSION`); `Base.astro` accepts `{ title: string; lang: 'vi' | 'en'; zone: string }`.

- [ ] **Step 1: Write the failing test**: `sync-ds` copies `atelier-ds.css` and `tokens.json` and the target `VERSION` equals the source `VERSION`.
- [ ] **Step 2: Run** `npx vitest run tests/sync-ds.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `scripts/sync-ds.mjs`. Fail with a clear message if the source dir is missing, and refuse (unless `--allow-dirty`) when the `atelier-ds` working tree is dirty, so the vendored `VERSION` matches committed code (it is dirty today: `DESIGN.md`, `package.json`, `test/build.test.mjs`).
- [ ] **Step 4: Run**; Expected: PASS. Then `npm run build` Expected: exit 0.

### Task 1.2: Content collection and 14-post port

**Files:**
- Create: `src/content.config.ts`, `scripts/port-posts.mjs`, `src/content/posts/*.md`, `tests/content.test.ts`

**Interfaces:**
- Produces: collection `posts` with fields `title: string; date: Date; tags: string[]; categories: string[]; lang: 'vi'|'en'; draft: boolean; series?: string`. Slug = filename without date prefix.

- [ ] **Step 1: Write failing tests**: count of non-draft posts is 14 (`_posts/` today), each `slug` matches the Chirpy permalink (`/posts/<slug>/`), a fixture post with `date` = build date + 30 days is still included in `dist/` (`future: true` parity; the real 2026-11-16 post would pass trivially).
- [ ] **Step 2: Run**; Expected: FAIL (collection empty).
- [ ] **Step 3: Implement** `port-posts.mjs` (copies `_posts/*.md`, strips date prefix, keeps front matter, adds `lang`); implement `[slug].astro`.
- [ ] **Step 4: Run** tests; Expected: PASS; `npm run build` produces `/posts/<slug>/index.html` for all 14.

### Task 1.3: URL contract and feed

**Files:** Create `src/pages/feed.xml.ts`, `src/pages/archives.astro`, `src/pages/tags/[tag].astro`, `src/pages/categories/[...path].astro`, `tests/urls.test.ts`

- [ ] **Step 1: Write failing test** against `dist/`: `/feed.xml`, `/sitemap.xml` (an alias or redirect to the `@astrojs/sitemap` index, which emits `sitemap-index.xml`), `/archives/`, one `/tags/<tag>/` exist; `/categories/<x>/` returns a redirect page pointing to `/archives/?c=<x>`.
- [ ] **Step 2: Run**; Expected: FAIL. **Step 3: Implement** the pages. **Step 4: Run**; Expected: PASS.

## Self-review notes

- Spec coverage: Q1-Q31 map to S0-S6; S2-S6 get their own plans after S0 shows whether the stage persists.
- Open items needing the user: wrangler token refresh (Q3), which tracks exist (Q21), final project list (Q17), character identity (Q31), CV PDF (Q20).
- Not covered here on purpose: the character itself (Blender posing, hero port), per Q31 and the overlay plan.
