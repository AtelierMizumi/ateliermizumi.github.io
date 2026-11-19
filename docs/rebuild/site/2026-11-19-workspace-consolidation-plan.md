# Workspace consolidation plan (one VS Code window)

Status: plan only, nothing executed. Execute phase by phase after the user approves. Parent: `2026-11-19-site-rebuild-master-plan.md`.

## Goal

One VS Code window shows everything the rebuild touches. No duplicate clones. Every folder has a known branch, remote, owner doc and "dirty/ahead" state that one command prints.

## Findings (checked read-only, 2026-11-19)

| Item | Finding | Verdict |
|---|---|---|
| `Tools/ateliermizumi.github.io` | Second clone of the same remote. Branch `master`, 15 commits behind, 0 ahead, 0 stash, 0 untracked, 1 branch. Its 2 uncommitted lines (`email: me@minhthuan.dev` in `_config.yml`, the same email in `_tabs/about.md`) are already in `Apps/ateliermizumi.github.io`. | **Duplicate. Safe to archive** after saving the patch. |
| `Keyboards/atelier-keypad-ds`, `-he` | Git worktrees of `atelier-keypad` (shared `.git`), not clones. | Keep. Not duplicates. |
| `docs/rebuild/inherited/codex-lab` | Copy of `Experiments/midnight-atelier-codex` (no git). Original has the models, videos and `node_modules`. | Keep the original until the pieces are ported (S3, S5), then archive. |
| `Experiments/atelier-hero-vrm` | Local branch `render-v4`, **no remote**, 1.7 GB, private models ignored. Only copy of that history. | Back up the history (git bundle). Never push. |
| `Experiments/atelier-hero-l2d` | No git, third-party IP, `PRIVATE.md`. | Keep local; never copied anywhere public. |
| `Tools/atelier-ds` | 7 uncommitted files on `release/0.1.0`. The site's `sync-ds` refuses a dirty tree. | Commit or stash them (user decision) before S1. |
| `~/Projects` root | Stray: `rev2-screenshot.png`, an offload transcript `.txt`, `.playwright-mcp/` logs. | Move to `_archive/`, do not delete. |
| `docs/rebuild/` | 17+ docs, untracked, flat. | Sort into `site/`, `hero/`, `../prototypes/`, `inherited/` (plan below), then track. |
| Editorial leftovers in the site repo | `_drafts/`, `assets/img/posts/arch-cachyos/`, 4 evidence logs, untracked. | Belong to the `editorial/*` branch. Keep out of the rebuild branch. |

## Phase 0: safety copies (no deletions)

- [ ] Save the Tools-clone diff: `git -C ~/Projects/Tools/ateliermizumi.github.io diff > ~/Projects/_archive/tools-clone-2026-11-19.patch`.
- [ ] Bundle the hero history: `git -C ~/Projects/Experiments/atelier-hero-vrm bundle create ~/Projects/_archive/atelier-hero-vrm-render-v4.bundle --all`. Check with `git bundle verify`. (Tracked files only; the private models are not in git and stay where they are.)
- [ ] Record `du -sh` and `git status -sb` of every folder in this plan into `docs/rebuild/evidence/2026-11-19-before.txt`.

## Phase 1: remove the one real duplicate

- [ ] Re-verify the Tools clone is clean relative to the patch (`git status -s` shows only the 2 known files; `git stash list` empty; `git rev-list --count @{u}..HEAD` = 0).
- [ ] `mv ~/Projects/Tools/ateliermizumi.github.io ~/Projects/_archive/ateliermizumi.github.io.tools-clone` (a move, not `rm`). Delete it for good only after the user confirms and 14 days pass.
- [ ] Move the root strays to `~/Projects/_archive/root-strays/`.

## Phase 2: one VS Code window

- [ ] Create `~/Projects/atelier.code-workspace` (outside every git repo, so no local paths enter the public site repo). Folders, in this order, with short names:

| Name | Path |
|---|---|
| 01 Site (Jekyll now, `site-next/` later) | `Apps/ateliermizumi.github.io` |
| 02 Design system | `Tools/atelier-ds` |
| 03 Hero prototype (private) | `Experiments/atelier-hero-vrm` |
| 04 Companion lab (reference) | `Experiments/midnight-atelier-codex` |
| 05 Keypad (Atelier6K) | `Keyboards/atelier-keypad` |
| 06 Projects featured | `Tools/mizu-l2d`, `Tools/mizu-fetch`, `Experiments/riceboot`, `Apps/KotobaFlow`, `Apps/miraigo` |
| 07 Profile repo | `Experiments/AtelierMizumi` |

- [ ] `settings` in the workspace: `files.exclude` and `search.exclude` for `**/node_modules`, `**/models/private`, `**/frames`, `**/*.vrm`, `**/dist*`; `git.autoRepositoryDetection: "subFolders"`; `git.openRepositoryInParentFolders: "never"`; the Source Control view then lists each repo separately with its branch.
- [ ] `tasks`: `Rebuild: status` runs `~/Projects/_workspace/rebuild-status.sh` (outside the repo: it holds local paths) (read-only; prints branch, dirty count, ahead/behind, last commit for each repo in the table). Also `Rebuild: dev` and `Rebuild: test` once `site-next/` exists.
- [ ] `extensions.recommendations`: `astro-build.astro-vscode`, `dbaeumer.vscode-eslint`, `esbenp.prettier-vscode`, `yzhang.markdown-all-in-one`, `ms-playwright.playwright`.
- [ ] Open it: `code ~/Projects/atelier.code-workspace`. Pin it as the only window used for this project.

## Phase 3: tracking that stays true

- [ ] **Map + ledger in one place:** `docs/rebuild/README.md` (map of every folder: path, role, branch, remote, private or not) and `docs/rebuild/STATUS.md` (slices S0 to S6 with status, the open inputs only the user can give, the commit hash per repo at each milestone). `rebuild-status.sh` output is pasted into `STATUS.md` at the end of each slice.
- [ ] **Sort `docs/rebuild/`:** `site/` (master plan, section structure, slice spec, design formula, UX research, this plan), `hero/` (character pipeline, render v2-v4 plans and ledgers, P3R docs, toon research, video analysis, overlay-later, session handoff), `../prototypes/`, `inherited/`. Update every cross-reference, then run a link check (`rg -o '\]\(([^)#]+)' docs/rebuild` plus a file-exists loop) and expect zero broken links.
- [ ] **Branches:** in the site repo create `rebuild/midnight-atelier` from `master` and commit only `docs/rebuild/` there (user must ask for the commit). The untracked editorial files stay for the `editorial/*` branch.
- [ ] **`.gitignore` additions (site repo):** `docs/rebuild/**/private/`, `docs/rebuild/**/*.vrm`, `docs/rebuild/**/frames/`, `site-next/node_modules`, `site-next/dist`.
- [ ] **`atelier-ds`:** commit or stash its 7 files so `sync-ds` can vendor a clean version.
- [ ] **No-push rule for local-only work:** `atelier-hero-vrm` has no remote; leave it that way. `midnight-atelier-codex`: `git init` locally with no remote if you want history (optional).

## Phase 4: verify

- [ ] `rebuild-status.sh` runs and lists every folder in the table with no "missing" lines.
- [ ] The workspace opens with all folders and Source Control shows one repo per folder (no Tools clone).
- [ ] Link check passes; `git status` of the site repo shows only expected paths.
- [ ] `~/Projects/_archive/` contains the patch, the bundle, the archived clone and the strays; nothing was deleted.

## Order and effort

Phase 0 and 1 take minutes and are reversible (moves only). Phase 2 is one file plus one script. Phase 3 is the only one that touches many files (the doc sort); do it as a single change so links never sit half-updated.
