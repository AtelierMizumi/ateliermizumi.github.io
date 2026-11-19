# Hero character: overlay later (decision 2026-11-19)

Decision: the web design continues first, and leaves a slot for the hero. The character is laid over the finished layout later, once the poses are fixed.
Reason: the author rejected every scene pose from v4 ("no pose passes"). Posing needs the Blender tooling (below) and a live session, and it must not block the site.

## 1. State when we paused
- Prototype: `~/Projects/Experiments/atelier-hero-vrm`, local branch `render-v4` (HEAD 90ddd5d, never pushed). Ledger: `2026-11-18-hero-render-v4-ledger.md`.
- Everything except the **pose quality** works and is verified:
  - water stack, shadow only on the white shape, confetti, splash / blot / circles / return bubbles;
  - the P3R Makoto import, the props, the mirror shard, per-menu cameras that keep the head in frame and the body out of the menu column.
- The six poses and cameras (`blender/scenes/*.py`) are rejected. The previews are in `blender/out/*.png` (local).

## 2. The slot the site must leave (the contract)
The hero is one self-contained stage. The site only provides a box and listens to events.

| Item | Value |
|---|---|
| Stage element | `<div class="stage" id="stage">` with `#hero` (WebGL canvas) and `#fx` (confetti canvas) inside; the canvases fill it (`inset:0`) |
| Size | fills its parent; `min-height: 560px`; the reference frame is 16:9, anchored left, height kept (`src/viewport.js`) |
| Character zone | the left ~50 % of the stage (x 0 to .5): white slanted panel from x 0 to .29 (bottom) / .40 (top), the character on and just right of it |
| Menu zone | the right of x .55: six menu items, tilted, plus the help line at the bottom right and the clock at the top right; the character must never cross into it |
| Menu events (page to hero) | `menu:select {index}`, `menu:confirm {index}`, `menu:back {index}` |
| Ready event (hero to page) | `hero:ready`; `body[data-stage]` = `model` / `sdf` / `ready` |
| URL parameters | `item=0..5`, `model=<key>`, `bg=<key>`, `tslow=<n>`, `cam=`, `rot=` |
| Reduced motion | the hero turns into a still frame; the page needs no extra work |
| Sections (items 0 to 5) | Projects, Journal, Archive, Tags, About, Contact |

Rules for the web design:
- Keep the left half of the hero area free of text or controls, so nothing is hidden by the character.
- Put the real menu in the right zone. It can be real links, because the hero only listens to the three menu events.
- Use a placeholder block (a plain panel with the section name, same aspect ratio) until the hero is wired in.
- Palette and type come from `atelier-ds` (`~/Projects/Tools/atelier-ds/DESIGN.md`); do not copy the prototype's colors.

## 3. Open work, in order
1. **Fix the six poses.** Each pose needs a reference frame (`models/private/refs/*.png`, cut from the menu video, local only).
   - Preferred route: open a new Claude Code session in the prototype folder (so `.mcp.json` loads blenderwright 3.1.1).
   - In Blender 5.2.4, press N, then blenderwright, then Start Server.
   - Pose with `set_pose` and IK chains, screenshot the viewport, compare it with the reference, then write the result into `blender/scenes/<scene>.py`.
2. Rebuild: `blender -b -P blender/build_scenes.py`. Then run the checks `framing`, `props`, `confetti`, `shadowonly`.
3. **Port into the site.** The prototype is plain HTML + ES modules (three 0.180, three-vrm 3.5.5, no bundler). Move `hero.js` and `src/` into the Astro site as a client-only island that mounts into the slot above.
4. Replace the placeholder background with one still image per section (`resolveBackground`, `assets/bg/<key>.webp`; the images are ours).

## 4. Constraints that stay
- Third-party art (Atlus models, ripped textures, video frames, the game's material values) stays in `models/private/` and is never committed or published. The published site needs its own licensed or original character (`models/sample.vrm` is licensed, but it is a stand-in).
- No push, never on `main`/`master`; commits only when asked.
- Unmerged v4 minors are in the v4 ledger (7 items).

## 5. Posing tool ladder (full table in `blender/README.md`)
Automatic (MediaPipe script, Media to Pose in the Blender GUI) → assisted (blenderwright MCP, IK) → manual (`blender/scenes/*.py`, Blender GUI). On these anime reference frames the automatic route read only 3 of 8 tries, so assisted is the main route.

> **Amendment 2026-11-19:** superseded in part by `../site/2026-11-19-site-rebuild-master-plan.md` (see its "Supersedes" table). The plan wins where they differ.
