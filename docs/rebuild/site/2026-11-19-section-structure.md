# Section structure (slice S1.5 spec)

Status: accepted by the user on 2026-11-19 as proposed, provisional until the wireframes in `../prototypes/section-wireframes.html` are reviewed. Parent: `2026-11-19-site-rebuild-master-plan.md`.

## Shared frame (X1-X5)

- **Transition from the menu (X1):** one pattern for all six sections. A white "/" slash sweeps across in < 400 ms (View Transitions); the selected word shrinks into the page title (shared element). The item's tint (the six tuned tints) becomes the section accent (title underline, active-row cursor). Red stays "you are here" only.
- **Page frame (X2):** HUD top-right (clock, breadcrumb, mini player); slanted display title left; content centre; key prompts bottom-right; character zone per page type. Corners never swap.
- **Sub-navigation (X3):** a slanted vertical sub-list only where a section has 3 or more children (Projects, Lounge). Everything else is a flat page: no tabs, no dropdowns.
- **Extra pages (X4):** `/404` (water scene, character "lost") and `/colophon/` (font OFL notices, asset credits, licences, tools). Not in the menu.
- **Footer (X5):** none on home. Content pages: a very small footer with RSS, GitHub, Colophon, year.

> **Experience first (2026-11-19):** every section below is rendered inside its own scene recipe (see `2026-11-19-roadmap-for-approval.md` section B). The structure here describes the content; the scene, motion and transitions come from the experience roadmap.

## Route map

| Route | Page type (atelier-ds §7) | Stage zone | Notes |
|---|---|---|---|
| `/` | home menu | hero-left (large) | clock intro first visit only |
| `/journal/` | listing | dock-br | featured post + rows + series rail |
| `/posts/<slug>/` | article | dock-br (small) | URL contract; never covers the text column |
| `/series/<name>/` | listing | dock-br | only series with 3+ posts |
| `/archives/` | listing | dock-br | year slabs, tag chips, Pagefind |
| `/tags/<tag>/` | listing | dock-br | same layout as Archive, pre-filtered (URL contract) |
| `/projects/` | selector + preview | mid-right | vertical sub-list, preview panel |
| `/projects/<slug>/` | case study | dock-br | problem, approach, result, numbers |
| `/portfolio/` | specs sheet | mid-left | vertical name, specs, highlights, CV |
| `/lounge/` | selector + player | mid-left | collections, now playing |
| `/contact/` | channels | mid-left | no form |
| `/colophon/`, `/404` | utility | dock-br / mid | not in menu |

## Per-section structure

### JOURNAL `/journal/`
- Top: one featured post (image, title, one-line summary). Below: rows of `date (mono) | title | tag chips | reading time`. A "Series" rail. No grid of identical cards.
- Journal = recent 10 + series. Archive = everything (J2).
- Post page: opening figure, title, meta, sticky TOC (right), body; end: series prev/next, related by tag, "Về Journal". No comments (J3).
- Series page: ordered list of posts with the current one marked; only for series of 3+ posts (J4).

### PROJECTS `/projects/`
- Left: slanted vertical list of projects (like the menu). Right: preview panel (short looped webp/webm) that changes on selection. Enter or click opens the project. Mobile: list, then one preview block (P1).
- Project page: name, one line, status chip (`shipped` | `active` | `experiment`), stack chips, links; 16:9 media; Problem, Approach, Result, Numbers; related Journal posts by tag; previous/next project (P2, P3).
- First six: `mizu-l2d`, `KotobaFlow`, `RiceBoot`, `Atelier6K`, `mizu-fetch`, `miraigo` (personal, attractive; no school work).

### PORTFOLIO `/portfolio/`
- One page: vertical `MINH THUAN`, a one-line role, a specs table (languages, stack, fields), 3-4 highlights linking into Projects, a CV download, a contact button. No timeline (F1).
- A short "ngoài giờ" block (Japanese, keyboards, music) linking to Lounge (F2).

### LOUNGE `/lounge/`
- Sub-list of collections (max 3 in v1). Selecting one shows tracks with a short note (liner notes open inline as an accordion; no per-track URL). A "now playing" area (title, time, controls) with bubbles driven by volume (L1, L2).
- If no track with clear rights exists (Q21), v1 is a curated link list with notes and the real player comes later.

### ARCHIVE `/archives/`
- Year slabs, post rows, tag chips and a Pagefind search box at the top. `/tags/<tag>/` is the same layout pre-filtered. Posts only in v1 (A1, A2).

### CONTACT `/contact/`
- No form (static site). A selectable list of channels: `me@minhthuan.dev`, GitHub, LinkedIn, each with a copy button, plus one line about response time. A Worker form (Hono) only if needed later (C1).

## Open for the visual review

- Do the six frames read as one family, with the menu's slant and cascade carried into each page?
- Is the character zone ever in the way of content at 1440 and 390?
- Does PORTFOLIO (9 letters) fit the menu zone with the cascade offsets? (Check in S2.)

## Findings from the wireframe render (2026-11-19, `prototypes/section-wireframes.html`)

> **Resolved in E0 (2026-11-19):** all six findings have decisions with numbers and an automated overlap check (119 checks): `2026-11-19-e0-layout-decisions.md`.

Drawn: Home (desktop and mobile) from the reference screenshot, six sections plus the post page on desktop, and the same eight on mobile 390 × 844. Checked by headless Chrome screenshots, not on a device.

1. **Mobile selected state collides with the white layer.** The selected item is a white wedge, and on mobile it sits over the narrow white layer, so it disappears (white on white). Mobile needs a different selected treatment (pink edge plus a cyan or deep-blue fill, red cursor). To settle in S2.
2. **Long labels still graze the content edge on desktop** (PORTFOLIO, PROJECTS) even after scaling the title by length. The title needs a hard width clamp tied to the white layer, tested with the real Barlow Condensed (the render used a wider fallback font).
3. **Home desktop: the vertical name `MINH THUAN` still runs into the bottom-left utility buttons** at 92 px. Shorten it, shrink it, or move the utility buttons.
4. **Home mobile: the vertical name and the poster overlap** in the left strip. The poster zone must stay clear of the name.
5. Mobile menu words fit at 34-38 px with the cascade offsets reduced to 0-14 px. The desktop offsets (0-1.6 em) do not fit on mobile; use smaller offsets.
6. The count box (top-left) and the character zone need a defined stacking order so the box never hides the character's head.
