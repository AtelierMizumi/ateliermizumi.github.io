# Rebuild status

Last updated: 2026-11-19. Update at the end of every slice and paste the output of the task **Rebuild: status (all repos)**.

## Slices

The working roadmap is now **experience first**: `site/2026-11-19-roadmap-for-approval.md` (E0 to E9). The S0 to S6 table below is the earlier technical split, kept for the history and the S0/S1 results.

(old plan: `site/2026-11-19-site-rebuild-master-plan.md`)

| Slice | State |
|---|---|
| Grill (31 questions + section structure) | done, accepted provisionally by the user |
| Workspace consolidation, phases 0-3 | done; docs committed on `rebuild/midnight-atelier` (`e2677c6`) |
| S0 spike (persisted canvas + audio) | done: 10/10 tests pass, also confirmed in real Chrome, see `evidence/2026-11-19-spike.md`; code in `site-next/spike/` (uncommitted) |
| S1 scaffold, `atelier-ds` vendor, 14-post port | done in `site-next/` (uncommitted): 18/18 tests (`npm test`, also under `TZ=UTC`); 14 posts at `/posts/<slug>/`, Atom feed (5 entries, ids = post URLs, like the live feed), `/sitemap.xml` (67 urls), tags, `/about/`, `/categories/*` redirects, `CNAME`. Limits: the archive does not filter by `?c=` yet (S3); posts keep a `<!-- prompt: warning -->` marker until the callout component (S3); real home, reading page and design are later slices |
| S1.5 visual gate | wireframes drawn: Home, six sections and post on desktop and mobile 390 (`prototypes/section-wireframes.html`); E0 resolved all six (`site/2026-11-19-e0-layout-decisions.md`, 119/119 overlap checks); next is E1 |
| E1 part A (menu selection feel) | built on the real page and compared with the 30 fps reference; waiting for the author's approval of the feel and of the rotation/tint question (`site/2026-11-19-e1-selection-analysis.md`); uncommitted |
| S2 to S6 | superseded by E2 to E9 in the experience roadmap |

## Inputs only the user can provide

- Confirm the output standard (`site/2026-11-19-menu-output-standard.md`): the parity checklist, the measured timings and the character socket budgets.
- The character model, rig, poses and clips are the author's, made by hand later.

- Confirm the Q13 deviation: `editorial_status` never gates publishing (only `draft: true` does).

- Refresh the wrangler token (expired 2026-10-20) for the Workers deploy (Q3).
- Tracks with clear rights for Lounge (Q21).
- CV PDF (Q20).
- Confirm the six featured projects (Q17).
- Whether to commit the spike code and evidence (`site-next/spike/`, `evidence/2026-11-19-spike.md`).

## Repo state (2026-11-19, from `rebuild-status.sh`)

| Folder | Branch | Dirty | Ahead/behind |
|---|---|---|---|
| Apps/ateliermizumi.github.io | rebuild/midnight-atelier | 6+ (editorial leftovers, spike, evidence) | 0/0 |
| Tools/atelier-ds | release/0.1.0 | 0 | ahead 1 (`6a9cb5d`, not pushed) |
| Experiments/atelier-hero-vrm | render-v4 | 1 | no remote (history bundled in `_archive/`) |

## Done on 2026-11-19

- Duplicate clone `Tools/ateliermizumi.github.io` archived to `~/Projects/_archive/` (its 2 uncommitted lines were already in the main repo; patch saved).
- `atelier-ds`: committed the `ambient` module (`6a9cb5d`), 51/51 tests passing, not pushed.
- Workspace: `~/Projects/atelier.code-workspace` and `~/Projects/_workspace/rebuild-status.sh`.
- `docs/rebuild/` sorted into `site/`, `hero/`, `prototypes/`, `inherited/`, `evidence/`.

## Findings

- `Apps/miraigo` is not a git repository (it is a featured project candidate); decide whether to `git init` it before it appears on the site.
- `Keyboards/atelier-keypad` has 27 uncommitted files on branch `revamp` (no upstream).

## Handoff 2026-11-20 (site-next, branch rebuild/midnight-atelier)

- Done and committed: E0, E1, E2 (water), E3 (clock loading), E5 (blot forward, droplets back: removed once, restored at the author's request), E7a (Journal list and post reading, `1c9f3ac`). E4 (per-item scenes/colours/poses) was tried and removed: the original menu has none, do not re-add.
- Test baseline: 35 Playwright (`npx playwright test` in `site-next`, WebGL via SwiftShader flags in the config) and 26 vitest, all green.
- Enter pressed during the 560 ms droplet transition: no longer reproduces (headless x15, in-app browser at 0-500 ms delays); guarded by tests/e1/enter-during-transition.spec.ts.
- E7b Projects done (uncommitted): the 6 confirmed projects (`src/data/projects.ts`), list on the white band, no per-item colours/scenes. Tests now 38 Playwright, 26 vitest. Not yet checked by eye; miraigo has no public repo so no link, blurbs are mine from READMEs and need the author's read.
- E7c-f done (plan `docs/superpowers/plans/2026-11-20-e7-remaining-scenes.md`): Portfolio (facts from about.md, no CV link until a PDF exists), Contact (email/GitHub/osu!, no form), Archive (already in frame; tests added), Lounge (shell + empty state, `tracks` empty until Q21), stub notes removed from the menu. Tests now 80 Playwright, 27 vitest. Checked by eye at 1366x768 and 390px (fixed: white-on-white headings, light guide text, archive plate). Wording to confirm: "second-year student" (written 2024-12-30, may be stale).
- Next: E6 sound, E8, E9 (needs the author's wrangler token).
- Pending author inputs: Projects/Portfolio wording review, tracks (Q21), CV PDF, wrangler token. Real-Chrome FPS via `/?debug` not yet reported.
