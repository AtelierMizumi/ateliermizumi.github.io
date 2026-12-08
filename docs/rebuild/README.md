# docs/rebuild: map

Everything for the Midnight Atelier rebuild. Open `~/Projects/atelier.code-workspace` in VS Code to see all the folders below in one window; run the task **Rebuild: status (all repos)** for a live branch/dirty/ahead report. Progress is in [`STATUS.md`](STATUS.md).

## Docs

| Folder | What | Start with |
|---|---|---|
| `site/` | Site plan, design and structure. **Start with `site/2026-11-19-experience-north-star.md` (the goal: a Persona 3 Reload-style menu experience)**, then `site/2026-11-19-site-rebuild-master-plan.md`, then `site/2026-11-19-section-structure.md` |
| `hero/` | Character and render research, plans, ledgers | `hero/2026-11-19-hero-overlay-later-plan.md` (the stage contract) |
| `prototypes/` | `home-motion.html` (home menu), `section-wireframes.html` (6 sections + post) | open in a browser |
| `inherited/` | Copies of earlier work from outside this repo (reference only, nothing private) | `README.md` inside |
| `evidence/` | Measurements and before/after state | |

## Folders outside this repo (in `~/Projects`)

| Path | Role | Private / never publish | Remote |
|---|---|---|---|
| `Apps/ateliermizumi.github.io` | This repo; Jekyll now, `site-next/` later | no | origin |
| `Tools/atelier-ds` | Design system (tokens, CSS, JS) | no | origin |
| `Experiments/atelier-hero-vrm` | Hero 3D prototype, branch `render-v4` | **yes** (Atlus models in `models/private/`) | **none, never push** |
| `Experiments/midnight-atelier-codex` | Companion lab (player, Astro integration notes) | models/videos inside | none (no git) |
| `Experiments/atelier-hero-l2d` | Live2D prototype | **yes** (third-party IP) | none (no git) |
| `Keyboards/atelier-keypad` (+ `-ds`, `-he` worktrees) | Atelier6K project | no | origin |
| `Tools/mizu-l2d`, `Tools/mizu-fetch`, `Experiments/riceboot`, `Apps/KotobaFlow`, `Apps/miraigo` | Featured projects (Q17) | no | origin (`miraigo` has no git) |
| `Experiments/AtelierMizumi` | GitHub profile repo | no | origin |
| `_archive/` | Backups and the retired duplicate clone | n/a | n/a |
| `_workspace/` | `rebuild-status.sh` (local paths, so outside any repo) | n/a | n/a |

## Moved on 2026-11-19 (old path to new)

Other repos still mention the old paths in comments. Left unchanged on purpose so those repos stay clean; update them when you next commit there.

| Old | New |
|---|---|
| `docs/rebuild/2026-11-16-midnight-atelier-slice-spec.md` | `docs/rebuild/site/...` |
| `docs/rebuild/2026-11-18-midnight-atelier-design-formula.md` | `docs/rebuild/site/...` |
| `docs/rebuild/2026-11-18-ux-direction-research.md` | `docs/rebuild/site/...` |
| `docs/rebuild/2026-11-18-hero-*`, `-p3r-*`, `-toon-shading-research.md`, `-session-handoff.md`, `2026-11-19-hero-overlay-later-plan.md` | `docs/rebuild/hero/...` |

Known external references: `Experiments/atelier-hero-vrm` (`README.md`, `hero.js`, `src/transitions.js`, `src/waterstack.js`), `Tools/atelier-ds/DESIGN.md`, `Experiments/midnight-atelier-codex/docs/superpowers/plans/2026-11-18-midnight-companion.md`.
