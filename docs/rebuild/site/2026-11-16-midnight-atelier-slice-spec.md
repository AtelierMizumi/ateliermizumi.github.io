# Midnight Atelier — prototype slice spec

Status: draft, direction A chosen 2026-11-16. No production code yet.

## Goal

Prove the Midnight Atelier direction end to end on a thin slice before any
migration: **menu → one project → one real blog post**. The slice decides
whether the stack (Astro + React Three Fiber + GSAP + MDX) holds up; it is not
the full site.

## Non-goals

- Migrating all 14 posts, tags/categories archives, or comments.
- Replacing the live Chirpy site. Chirpy stays deployed until parity (below).
- WebGPU. Use `WebGLRenderer`; revisit after the slice.
- Character/game models. Identity comes from one original abstract object or monogram.

## Stack and responsibilities

| Layer | Owns |
|---|---|
| Astro (content collections, MDX) | routes, metadata, post rendering, RSS, sitemap |
| React Three Fiber / Three.js (island) | the scene on `/` and `/projects/*` only |
| GSAP | menu and route-transition timing |
| HTML/CSS | navigation, headings, article body, code blocks, TOC |

Persistent scene across pages: Astro View Transitions + `transition:persist` on
the canvas island. Only reconsider SvelteKit + Threlte if this fails in the slice.

Location: new Astro project in its own directory/branch (e.g. `site-next/` on
branch `rebuild/midnight-atelier-slice`). Do not touch the editorial branch.

## Slice routes

| Route | Content | 3D |
|---|---|---|
| `/` | hero object + menu (Projects, Journal, About) | yes |
| `/projects/<one-project>/` | one real project; selecting it changes camera/light/preview | yes (same persisted scene) |
| `/posts/window-manager-typescript-state-to-rectangles/` | real post migrated from `_posts/` | **no** — scene recedes/unmounts, zero 3D JS on the page |

## Interaction rules

- Menu is DOM + GSAP, keyboard reachable, visible focus; the canvas never holds navigation.
- Selecting a project changes the scene meaningfully (angle, light, preview), not decoration.
- Enter-post transition ≤ 400 ms; never blocks reading or input.
- `prefers-reduced-motion`: no camera moves, cross-fade only.
- No WebGL / low-power: static poster image in place of the canvas; site fully usable.

## Performance budget (to measure, not promise)

- Post page: 0 KB of Three.js/R3F JS; LCP < 2.0 s on throttled mobile (Lighthouse "Mobile").
- Home: Three.js loaded lazily after first paint; text and menu visible before the scene.
- Record real numbers (Lighthouse + bundle size) in the slice report; no claims without them.

## URL contract (must hold before cutover, check in slice for the one post)

Current site: `https://blog.minhthuan.dev`, Chirpy permalinks.

- Posts: `/posts/<filename-slug>/` (filename without date prefix) — keep exactly.
- Tabs: `/about/`, `/archives/`, `/categories/`, `/tags/`.
- Archives: `/categories/<name>/`, `/tags/<name>/`.
- `/feed.xml`, `/sitemap.xml`, `CNAME`.
- Front matter `title/date/categories/tags` maps 1:1 into the content collection schema.

## Deploy note

Astro needs GitHub Actions (`withastro/action`) instead of the legacy Jekyll
build. Only switch the Pages source at cutover; the slice deploys to a preview
(or runs locally).

## Acceptance criteria for the slice

1. `pnpm build` passes; the three routes render.
2. The post page HTML matches the original content (headings, code blocks, images) and ships no 3D JS.
3. Keyboard-only: reach every menu item and the post from `/`.
4. Reduced-motion and no-WebGL fallbacks work (checked in browser devtools).
5. Lighthouse mobile run for `/` and the post page saved under `docs/rebuild/evidence/`.
6. Short report: what felt right, what didn't, go/no-go on migration.

## Open questions (decide during the slice)

- ~~Which project is the showcase?~~ **Decided 2026-11-18: mizu-l2d.**
- Monogram vs abstract object for the identity mark. **Open.** Leaning: sharp geometric monogram over a soft water reflection (see Visual reference).
- Light theme: needed at launch, or dark-only? **Open.** Leaning dark-only for the slice, consistent with the blue-on-dark reference below.

## Visual reference (not yet applied to this spec)

The author wants the look inspired by Persona 3 (Reload). Research is done and committed:
`~/Projects/Tools/dotfiles/docs/research/persona3-design.md` (dotfiles commit `49f8dd3`, 2026-10-28 session).
Principles it extracted: one concept drives motion; a narrow blue palette with meaning; hard city lines against soft water;
motion as the accent; readability first. Not yet done: a Figma mockup, and mapping these onto the blog/portfolio (this slice).
Persona is Atlus IP: take design principles only, never characters, logos or original assets in the public repo.

> **Amendment 2026-11-19:** superseded in part by `2026-11-19-site-rebuild-master-plan.md` (see its "Supersedes" table). The plan wins where they differ.
