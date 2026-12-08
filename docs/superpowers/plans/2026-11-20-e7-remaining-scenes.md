# E7 Remaining Scenes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill the Portfolio, Archive, Contact and Lounge scenes with real content inside the existing P3R frame, following the pattern E7a (Journal) and E7b (Projects) set.

**Architecture:** Each scene keeps its `SceneStub` shape/background and gets content in `<slot />`, data in `src/data/*.ts` (as `projects.ts`), styles appended to `src/styles/scenes.css` scoped by `.scene--<kind>`, and one Playwright spec in `tests/e7/`. No per-item colours, scenes or poses (E4 was removed; do not re-add).

**Tech Stack:** Astro (site-next), TypeScript, Playwright (WebGL via SwiftShader flags in the config), vitest.

**Spec:** `docs/rebuild/site/2026-11-19-experience-north-star.md` (content goes inside the P3R frame from the start); state and baseline in `docs/rebuild/STATUS.md` ("Handoff 2026-11-20"). Baseline: 38 Playwright (`npx playwright test` in `site-next`), 26 vitest (`npx vitest run`), all green at `2d66933`.

## Global Constraints

- Work in `site-next/`; branch `rebuild/midnight-atelier`. Never commit to `master`/`main`. Commit only per task, never push.
- No facts invented: every line of copy comes from `src/content/pages/about.md`, a project README, or the author. Anything the author has not supplied is a labelled gap, not placeholder prose.
- No per-item colours, scenes or poses (E4 is dead).
- External links: `target="_blank" rel="noopener noreferrer"`.
- Esc/Backspace returns home (already bound by `SceneStub`); do not rebind.
- Readable body text on the scene: contrast ≥ 7:1 against the worst-case background (the Journal test shows the method).
- Mobile: usable at 390 px wide, no horizontal overflow.
- Do not run `astro check` (it hangs on a package prompt). Verify with vitest and Playwright.
- No attribution lines in commit messages.

## Review Focus

- Portfolio opened with no CV PDF supplied: must show no dead "CV" link.
- Contact `mailto:` and links must not be duplicated into visible tracking or forms; there is no backend, so no form.
- Lounge with an empty track list (rights not cleared, Q21): must render an honest empty state, not a broken player or autoplay.
- Lounge audio must never autoplay and must stop when leaving the scene.
- Archive with a year that has one post, and many posts: heading and list stay aligned; page scrolls inside the plate, not the viewport.
- Mobile 390 px on all four scenes: no horizontal scroll, back button reachable.

---

### Task 1: Portfolio scene

**Files:**
- Create: `src/data/portfolio.ts`, `tests/e7/portfolio.spec.ts`
- Modify: `src/pages/portfolio.astro`, `src/styles/scenes.css`

**Interfaces:**
- Produces: `export const portfolio: { name: string; role: string; facts: string[]; links: { label: string; href: string }[]; cv?: string }` in `src/data/portfolio.ts`.

- [ ] **Step 1: Write the failing tests** in `portfolio.spec.ts` (same `beforeEach` as `projects.spec.ts`): `portfolio shows the name and facts inside the frame` (`.scene__slab` is `PORTFOLIO`; `[data-portfolio] h2` has the name; `[data-portfolio] li` count equals `facts.length`); `no CV link while cv is unset` (`[data-cv]` count is 0); `external links are safe` (every `[data-portfolio] a[href^="http"]` has `target=_blank` and `rel` containing `noopener`); `Esc returns to the home`.
- [ ] **Step 2: Run** `npx playwright test tests/e7/portfolio.spec.ts` — Expected: FAIL (no `[data-portfolio]`).
- [ ] **Step 3: Implement** `portfolio` data from `about.md` only: name "Minh Thuận Trần" (git author), second-year student at VKU, email `me@minhthuan.dev`, GitHub `AtelierMizumi`, osu! `thuanc177`; leave `cv` undefined. Render in `portfolio.astro` as a `<div data-portfolio>` with `h2`, `p`, `ul` of facts, links; render `<a data-cv href={cv}>` only when `cv` is set.
- [ ] **Step 4: Style** `.scene--portfolio .scene__body` on the white disc: dark text, `max-height:70vh; overflow:auto`, width `min(44vw,560px)`, single column under 700 px; text must not sit under the character area on the right.
- [ ] **Step 5: Run** the spec — Expected: PASS. Then `npx vitest run` — Expected: 26 passed.
- [ ] **Step 6: Commit** `feat(site-next): portfolio facts inside the P3R frame`.

### Task 2: Contact scene

**Files:**
- Create: `src/data/contact.ts`, `tests/e7/contact.spec.ts`
- Modify: `src/pages/contact.astro`, `src/styles/scenes.css`

**Interfaces:**
- Produces: `export const contacts: { label: string; value: string; href: string }[]` in `src/data/contact.ts`. Consumes nothing from Task 1; reuses the email/GitHub/osu! values (copy them, do not import across data files).

- [ ] **Step 1: Write the failing tests**: `contact lists email, GitHub and osu!` (`[data-contacts] a` hrefs are `mailto:me@minhthuan.dev`, `https://github.com/AtelierMizumi`, `https://osu.ppy.sh/u/thuanc177`); `there is no form` (`form` count is 0); `http links are safe`; `no horizontal overflow at 390px` (`page.setViewportSize({width:390,height:844})`, `document.documentElement.scrollWidth <= innerWidth`).
- [ ] **Step 2: Run** the spec — Expected: FAIL.
- [ ] **Step 3: Implement** `contacts` and render a `<ul data-contacts>` in `contact.astro` (the `mailto:` link omits `target`).
- [ ] **Step 4: Style** on the light diagonal slab: dark text, large `Barlow Condensed` labels, links as full-row targets (min height 44 px).
- [ ] **Step 5: Run** the spec — Expected: PASS.
- [ ] **Step 6: Commit** `feat(site-next): contact links inside the P3R frame`.

### Task 3: Archive scene check and tests

`archives.astro` already renders posts by year inside `SceneStub`; this task proves it and fixes only what the tests find.

**Files:**
- Create: `tests/e7/archive.spec.ts`
- Modify (only if a test fails): `src/pages/archives.astro`, `src/styles/scenes.css`

- [ ] **Step 1: Write tests**: `archive groups every published post under a year heading, newest year first` (headings in `.scene__body h2` are strictly descending numbers; link count equals the unique post URLs in `/sitemap.xml` under `/posts/`); `a post opens and Esc returns` — opens the first link, expects `/posts/` in the URL (note: Esc from a post goes to the Journal per E7a; assert that, not the archive); `body scrolls inside the plate` (`.scene__body` has `scrollHeight > clientHeight` or fits, and `document.documentElement.scrollHeight <= innerHeight`); `no horizontal overflow at 390px`.
- [ ] **Step 2: Run** `npx playwright test tests/e7/archive.spec.ts` — Expected: tests that fail identify real defects; if all pass, no code change.
- [ ] **Step 3: Fix** only failing cases; record in the commit body what failed.
- [ ] **Step 4: Run** the full suite `npx playwright test` — Expected: all pass.
- [ ] **Step 5: Commit** `test(site-next): archive scene grouping and overflow`.

### Task 4: Lounge scene (shell, gated on Q21)

Tracks need clear rights (Q21, author input). Build the shell with an empty state now; the track list is data the author fills later.

**Files:**
- Create: `src/data/tracks.ts`, `tests/e7/lounge.spec.ts`
- Modify: `src/pages/lounge.astro`, `src/styles/scenes.css`

**Interfaces:**
- Produces: `export interface Track { title: string; artist: string; src: string; license: string }` and `export const tracks: Track[] = []` in `src/data/tracks.ts`.

- [ ] **Step 1: Write the failing tests**: `empty track list shows a plain empty state, no audio element` (`[data-lounge-empty]` visible, `audio` count 0); `no media autoplays` (no `audio[autoplay]`, and `page.evaluate(() => [...document.querySelectorAll('audio')].every(a => a.paused))`); `Esc returns to the home`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** `lounge.astro`: when `tracks.length === 0` render `<p data-lounge-empty>` with the line "Chưa có bài nào." (neutral, no promise); otherwise render each track as a `<li>` with title, artist, license text and a native `<audio controls preload="none" src>` (no autoplay). Add an `astro:before-swap` handler that pauses all `audio`.
- [ ] **Step 4: Add one test with a fixture** — vitest `tests/tracks.test.ts`: every entry of `tracks` has non-empty `title`, `artist`, `src`, `license` (passes vacuously now; guards the author's later edit).
- [ ] **Step 5: Run** `npx vitest run` and the lounge spec — Expected: PASS.
- [ ] **Step 6: Commit** `feat(site-next): lounge shell with honest empty state`.

### Task 5: Menu notes, status and full verification

**Files:**
- Modify: `src/data/menu.ts`, `docs/rebuild/STATUS.md`

- [ ] **Step 1: Remove `tempNote`** from the `portfolio`, `lounge` and `contact` entries (and `projects`, `journal` if still stale) in `MENU`; `href` stays. Check that no test asserts those notes: `rg tempNote tests src`.
- [ ] **Step 2: Run** `npx vitest run` and `npx playwright test` — Expected: vitest 26+ passed, Playwright all passed; report the exact counts.
- [ ] **Step 3: Update `STATUS.md`**: mark E7c–f done, new test counts, and list what stays with the author (CV PDF, tracks, wording review).
- [ ] **Step 4: Commit** `docs(rebuild): E7 scenes done; status`.

---

## Later work (not planned in detail; each needs an author input first)

| Item | Blocked on | Note |
|---|---|---|
| CV link in Portfolio | CV PDF file | Set `portfolio.cv`; Task 1 test already covers the unset case |
| Lounge tracks | Q21: tracks with clear rights | Fill `tracks`; guarded by Task 4 vitest |
| E6 sound | Track list, scope decision | Needs its own spec |
| E8 | Scope not stated in `STATUS.md` | Ask the author before planning |
| E9 deploy | Wrangler token | Needs its own spec |
| Known bug | none | Enter pressed during the 560 ms droplet transition is dropped by the router |
| Real-Chrome FPS | Author runs `/?debug` | Report numbers back |

## Self-review notes

- Spec coverage: the four remaining scenes each have a task; Archive is test-first on existing code, not a rewrite.
- Review Focus items map to: CV (Task 1, step 1), form/duplication (Task 2), empty tracks/autoplay (Task 4), year grouping/scroll (Task 3), 390 px (Tasks 2, 3).
- Names consistent: `portfolio`, `contacts`, `tracks`, `Track`; data attributes `data-portfolio`, `data-contacts`, `data-lounge-empty`.
- Known soft spot: the 390 px check for Portfolio and Lounge relies on the shared CSS; add the same overflow test there if Task 1/4 styling touches width.
