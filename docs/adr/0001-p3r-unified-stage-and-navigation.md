# ADR 0001: Unified P3R WebGL2 Stage, Per-Route Poses, and Smart Navigation

- **Status:** Accepted
- **Date:** 2026-12-09
- **Context:** `ateliermizumi.github.io` (`minhthuan.dev`) & `p3r-reload-menu` (`p3r-menu.minhthuan.dev`)

## Context

After embedding `p3r-menu.minhthuan.dev/?embed=hero` (Makoto `PC0051`) into `minhthuan.dev`, visual inspection revealed five coupled structural defects:
1. Offsetting the 1080p character blit quad upward (`heroOffsetY = -20`) without backdrop fill left an exposed gap strip along the bottom viewport edge.
2. Makoto's `CaRtOp` shader samples `CampBackdrop` (classroom + `WaterLight`) inside character shadow regions. Rendering `minhthuan.dev`'s own procedural water canvas underneath a transparent iframe created a hard silhouette boundary around Makoto.
3. The initial `?embed=hero` endpoint hardcoded `CampTopStart`/`CampTopLoop` instead of switching to each P3R submenu's camera, backdrop, animation pair, and render mode.
4. Subpage View Transitions hid `.stage__makoto` via CSS (`visibility: hidden`), interrupting continuity; `.scene__body` layouts on Reading Mode (`/posts/<slug>/`) left the right half empty while obscuring Makoto behind the prose plate.
5. Bottom-right `.guide__prompts` were non-clickable text spans and lacked P3R's right-click Cancel/Back affordance.

## Decision

1. **Unified Single-Canvas Stage (`CampBackdrop` + `PC0051`):** Move `CampBackdrop` (including optional `root-white-wedge`) directly into `p3r-reload-menu`'s `?embed=hero` output (`object-fit: cover; object-position: center bottom;`) with zero vertical quad offset, and suppress duplicate blog water/shape layers when Makoto is active (`html[data-makoto-active="1"]`). Extend the `postMessage` contract (`atelier:scene` + `atelier:control`) for all 11 Scene Profiles (`main`, `journal`, `post`, `projects`, `portfolio`, `music`, `lounge`, `about`, `archive`, `contact`, `config`).
2. **Smart Right-Click Back & Unified Clickable KeyHelp:** Bind `contextmenu` globally as Cancel/Back except when the user right-clicks selected text, `<pre>/<code>`, inputs, images, external links, or holds `Shift`. Replace static `<span>` prompts with clickable, device-aware `p3r-keyhelp` controls across `/` and all subpages.
3. **Two-Column Reading Mode:** Restructure `/posts/<slug>/` into a left-center prose column + top-right TOC/series rail, assigning the `post` Scene Profile (`socialLink` `CommuListStart -> CommuListLoop`) to the open lower-right corner.

## Alternatives Considered

- **Retaining a transparent character iframe over `ateliermizumi`'s CSS/WebGL background:** Rejected because `CaRtOp` physically requires pixel-identical `CampBackdrop` continuity across the silhouette boundary; matching two independent shader pipelines pixel-for-pixel is fragile.
- **Global unconditional right-click hijacking:** Rejected because technical blog readers frequently right-click to copy code snippets or open reference links in new tabs.

## Consequences

- `minhthuan.dev` retains a lean Astro bundle (`p3r-reload-menu` owns 3D shaders and R2 asset streaming).
- Cross-screen transitions keep Makoto continuously animated while swapping `Start -> Loop` poses cleanly per route depth.
- All 11 routes require paired pose/content-plate placement so text plates never occlude Makoto's face.
