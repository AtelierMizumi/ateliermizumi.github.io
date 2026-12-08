# Session handoff, 2026-11-18 (written before /compact)

> **Update (after compaction, 2026-11-18 late):**
> - v3 Tasks 3 (5c47789) and 4 (73067c9) are done.
> - The research is in `2026-11-18-p3r-render-pipeline.md`.
> - The author chose Blender + blender-mcp, the FBX in `Makoto Yuki.zip`, and one still image per section.
> - **v4 done (2026-11-19):** local branch `render-v4` in atelier-hero-vrm, 10 commits (67e7075..2a842c8). Ledger: `2026-11-18-hero-render-v4-ledger.md`. Run `?model=makoto-p3r&item=0..5`; rebuild scenes with `blender -b -P blender/build_scenes.py`.
> - **Update 2026-11-19:** the author rejected all six poses. The site design continues first with a slot for the hero; the character is overlaid later. Plan: `2026-11-19-hero-overlay-later-plan.md`.
> - The rest of this file is history.

Read this first after compaction. The spec files listed below are the authority; this file only records state and the open request.

## Where the code is
- Prototype: `~/Projects/Experiments/atelier-hero-vrm`, local git branch `render-v2` (no remote, never push).
  - Viewer: `python3 -m http.server 8791 --bind 127.0.0.1`. Checks: `check/run.sh <check> "<query>"` (headless; it retries the model fetch). The `face`/`rest` checks and SDF generation need the real Chrome through the Claude extension (`check/check.html?c=<name>&q=<urlencoded>`).
  - SDF sink, only while generating: `python3 -I tools/sdf-sink.py` (port 8792, origin-checked).
- v2 is done: 14 commits; ledger at `docs/rebuild/hero/2026-11-18-hero-render-v2-ledger.md`.
- v3 (plan `docs/rebuild/hero/2026-11-18-hero-render-v3-plan.md`, analysis `…-p3r-video-analysis-v3.md`). The user asked for Tasks 1–4; Task 5 (transitions) was deferred.
  - Task 1 done (859a4f7): see-through = water × tint, plus full-frame animated caustics. **The user rejected the full-frame caustic net** (see below).
  - Task 2 done (89b26b6): white cloth, hands and body skin are unlit.
  - **Task 3 in progress, uncommitted:**
    - `hero.js` adds `backdropSize()` / `bufferSize()` hooks.
    - `check/checks.js` adds the `crisp` check. It is RED: the backdrop is 600×375 while the buffer is 1200×750.
    - Next step: in `drawBackdrop`, draw at the full `res` (scale fonts and polygons by `res.y`), use NearestFilter with no mipmaps, and redraw in `layout()`. Run `crisp` on both models, then commit `fix(backdrop): draw the giant type at full resolution`.
  - Task 4 (nose + blush) is not started.
  - Workspace ledger: `.superpowers/sdd/2026-11-18-hero-render-v3-plan/progress.md` (git-ignored).
- Untracked `2026-11-18-211339-…txt` in the repo root is the user's /export. Leave it alone; do not commit it.

## The user's latest request (2026-11-18, verbatim intent)
1. **Continue the unfinished work** (v3 Task 3 → Task 4).
2. **Water is wrong now.** The original does not render a polygon caustic mesh over the whole screen. The v2 look ("only partly surfacing near the top") was fine; full coverage killed the depth. Rebuild the water as P3R does, back to front, everything transparent:
   1. Background: the scene posterized, then gradient-mapped from the character's tone (Makoto: deep blue → white). Warp it like a waving flag (the underwater look), then tint everything light blue.
   2. **Two caustic layers** in separate buffers, lightly blurred (the user's image 26):
      - Caustic 1: a cyan band of blobs hanging from the surface, with drip blobs below it.
      - Caustic 2: a light-cyan streaky patch (a sun glint).
   3. A transparent dark-blue gradient for depth, then a lighter light-blue gradient on top.
   4. The **cool-white shape**: the only layer the character casts its shadow on (the background does not).
   5. Text indicators (giant words).
   6. The 3D model, transparent and flat, with anti-aliasing where needed.
   7. Confetti particles near the character.
   8. Buttons and UI last.
   - The menu pass order the user gave: a Z pre-pass of the 3D model, then "lighting" with no lights (shadow mapping etc. skipped), then a screen-space mask, then the UI. Image 32 is the full in-game pipeline (Z prepass, shadow maps, opaque + diffuse, SSAO, deferred shadows, indirect, transparent, colorize, AA + final colorize + bloom); for the menu only the subset above matters.
3. **Plan an analysis of Acerola's video** https://www.youtube.com/watch?v=dVWkPADNdJ4 **from 19:30 onward** (the menu part): transcript cut from 19:30, plus frame analysis. Use the same method as for the WuWa video (uvx youtube-transcript-api, uvx yt-dlp, ffmpeg contact sheets).
4. **Per-menu scenes** (images 27–31, 33). Same pipeline; they differ in idle animation, expression and pose:
   - Skill: Makoto upside down holding the **evoker gun**.
   - Item: face up, fingers spread, as if falling into the water, fully submerged.
   - Equip: Makoto small in frame when the menu has wide elements; his **MP3 player and necktie float** as if sinking.
   - Quest: sitting **backwards on a chair** (school setting). The chair is not visible, but a **chair falls** on the left.
   - Social Link: standing centered with the full background; a **white rectangle cuts across his body**; confetti below the waist; **tarot cards fall** in the dark left background; he holds a card.
   - Stats: lying down holding a **mirror shard**. The mirror can render something, e.g. another character's face, fitting the Persona mask idea; it could double as the selector.
5. The video also covers battle UI, camera angles and posing. **The user says my camera framing and pose rigging are very bad.** Research MCP servers or skills that help with posing and camera (e.g. a Blender MCP, pose libraries, `.vrma`/FBX animation import, IK).
6. Missed from the Ultipuk Godot project: **bubbles when returning to the menu**, triggered after the clock finishes its spin or on return to the main menu. Full write-up: https://ultipuk.xyz/blog/recreation-of-persona-3-reload-ui/
7. Other sources:
   - https://adrian-kowalik.com/projects/persona-3-reload-ui-recreation
   - https://github.com/deltea/p3r-pause-menu (official video composited in, not real rendering; site https://p3r.deltea.space/)
   - UI database https://www.gameuidatabase.com/gameData.php?id=1884
8. **New, more exact models (local only, never publish; Atlus IP):** `/home/thuanc177/Downloads/Persona3ReloadedModels/`. It contains `makoto-yuki-persona-3-reload(.zip)`, Makoto and Mitsuru XPS (.rar), `AllModelXPS`, and `Player.7z`. The disclaimer may restrict them to viewing in Blender. Read the license/readme in each before use. Downloaded archives are untrusted: extract each into its own new directory and do not run anything from them.
9. The user mentioned the skills /ask-matt, /writing-plans, /grill-me, /grill-with-docs, and said browser skills and tools may be used freely.

## Suggested order after compaction
1. Finish v3 Task 3 (state above), then Task 4. Re-scope Task 1's water under item 2.
2. Run the Acerola analysis (19:30→) plus the Ultipuk blog, then write `docs/rebuild/…-p3r-render-pipeline.md`.
3. Grill the open decisions (which model to use and its license, the posing tool, scope per menu), then write a v4 plan with writing-plans: water pipeline rebuild, per-menu scene props (gun, MP3/tie, chair, cards, mirror), return bubbles, posing/camera tooling.

## Standing constraints
- Third-party art (Atlus models, ripped assets, video frames) stays local; never commit or publish it.
- Commit only on the user's request or as part of an approved plan. No push. Never use main/master.
- Replies to the user are in Vietnamese, short; decisions go at the end.
