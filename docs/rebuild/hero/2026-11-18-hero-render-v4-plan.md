# Hero Render v4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the menu frame the way P3R draws it:
- a layered underwater background (caustics only near the surface);
- a character shadow only on the white shape;
- per-menu poses, cameras and props authored in Blender;
- confetti, bubbles and the menu transitions.

**Architecture:** Three phases, each shippable on its own.
- **A** (no new tools): the water stack and the shadow rule inside `hero.js`. Pure math goes in `src/waterstack.js`.
- **B** (Blender): versioned bpy scripts in `blender/` produce `scenes.glb`, holding the model, actions, cameras and props, which three.js plays.
- **C** (2D effects): confetti, the splash and bubble frames, and the blot / double-circle transitions.

**Tech Stack:**
- three 0.180.0, @pixiv/three-vrm 3.5.5, `node --test`;
- headless Chrome plus the Claude in Chrome extension;
- Blender (Arch `extra/blender`), blender-mcp 2.3.1 (MIT, reviewed 2026-11-18).

**Spec:**
- `docs/rebuild/hero/2026-11-18-p3r-render-pipeline.md`: §1 the layers and values, §2 the character, §3 transitions, §4 the menu scenes, §5 tooling, §6 the background source.
- Decisions taken 2026-11-18:
  - posing in **Blender + blender-mcp**;
  - prototype model: **the FBX in `Makoto Yuki.zip`**;
  - background source: **one still image per section**.
- v2/v3 plans and ledgers stay valid where this plan does not override them. This plan **supersedes v3 Task 1's caustic net and v3 Task 5**.

## Global Constraints
- **Project and branch:** `~/Projects/Experiments/atelier-hero-vrm`, new local branch `render-v4` from `render-v2` HEAD. Never pushed.
- **Third-party art** stays in git-ignored `models/private/` and is never committed or published. This covers the Atlus models and textures from `~/Downloads/Persona3ReloadedModels/`, the game MI JSON values (only the numbers in the spec), and video frames.
- **Archives:** each is extracted into its own new empty directory under `models/private/src/<name>/`. Nothing inside them is executed.
- **Ultipuk has no license:** none of its textures, masks or SVG frames are copied. Every mask, frame and prop is drawn by us, in code or in our Blender scripts.
- **blender-mcp:**
  - pinned `uvx blender-mcp==2.3.1`, run with `BLENDER_MCP_DISABLE_TELEMETRY=true`;
  - the add-on is installed from the reviewed clone, with the add-on telemetry preference off;
  - the Poly Haven, Sketchfab, Hyper3D, Meshy and World Labs integrations stay disabled.
- **Poses** live in versioned bpy scripts (`blender/scenes/*.py`) that also run headless with `blender -b -P`. MCP session state is never the source of truth.
- **Colors** are raw sRGB. The layer values are copied verbatim from spec §1:
  - gradient map steps `#060A2B #0C124C #1B38F0 #3351FF #FCFEFE` at offsets `0 .31 .48 .77 .81`;
  - tint `#007FD2` at α .82;
  - caustic 1 `#54EDEA` at α .25, cut .79; caustic 2 `#96E3EF` at α .47, cut .48; both update 6 times/s;
  - warp amp .02, wavelength .08, speed .5;
  - blur σ 1.4 at ⅓ resolution;
  - dark gradient bottom `#000F6D` α 1 → 7.5 % `#00077C` α .78 → top `#1043F5` α 0;
  - light gradient (additive) transparent below 47 % → top `#00FCF2` α .39.
- **Menu → scene mapping** (prototype items):

  | Item | Scene (spec §4) |
  |---|---|
  | 0 Projects | Skill |
  | 1 Journal | Stats (mirror shard) |
  | 2 Archive | Equip (small, MP3 + tie) |
  | 3 Tags | Quest (chair) |
  | 4 About | Social Link (cards) |
  | 5 Contact | Item (sinking) |

- Every check runs on `item=…` (sample VRM) and on the Makoto model. Visual steps are also checked in real Chrome.

## Review Focus
1. **Depth:** the bottom of the frame must stay deep blue at every water time. Caustics never reach below mid-height. Check `causticband`, Task A1.
2. **Stepped motion:** caustics change at 6 Hz, never every frame, including after a tab regains focus with a large `dt`. Unit test `steppedTime`, Task A1.
3. **Shadow leak:** the ghost must never darken or lighten water pixels, including where the panel edge is antialiased. Check `shadowonly`, Task A3.
4. **Resize:** all ⅓-resolution buffers and the type canvas follow a window resize. The `crisp` check is extended, Task A2.
5. **Reduced motion:**
   - no warp or caustic stepping (a frozen still);
   - confetti and bubbles off;
   - transitions are a 100 ms fade.
   - Check `still` with `RM=1`, Task C2.

---

## Phase A: the water stack and the shadow rule

### Task 1 (A1): The P3R water stack (spec §1 layers 1–9)
**Files:**
- Create `src/waterstack.js` and `test/waterstack.test.mjs`.
- Modify `hero.js`:
  - replace `waterMat` with `bgMat` and `causticMat` (⅓-res RTs), plus `blurMat` and `stackMat` (full-res `waterRT`);
  - remove `burn`.
- Modify `check/checks.js`:
  - add `causticband` and `stepped`;
  - replace `waterflow` with `throughwater`.

**Interfaces:**
- Produces, in `src/waterstack.js`:
  - `GRADIENT_STEPS` = `[[0,'#060A2B'],[.31,'#0C124C'],[.48,'#1B38F0'],[.77,'#3351FF'],[.81,'#FCFEFE']]`;
  - `gradientMap(luma) => [r,g,b]` (0..1), constant steps, BT.601 luma in;
  - `warpUv([u,v], t, {amp=.02, waveLen=.08, speed=.5}) => [u,v]`;
  - `steppedTime(t, ups=6) => number`;
  - `causticMask1(u, v) => 0..1`: our own drawing. It is white above a hill-shaped edge `edge(u) = .68 + .05·sin(6.1u+1.2) + .025·sin(15.7u)` (v = 1 at the top), black below `edge − .12`, with a soft drip ramp in between;
  - `causticMask2(u, v) => 0..1`: a soft ellipse centered at (1 − 432/1920, 1 − 240/1080) with radii (256/1920, 256/1080), multiplied by horizontal streaks `.6 + .4·sin(v·90 + sin(u·7)·3)`.
- Produces, on `__hero`:
  - `causticPixels() => {px, w, h}`: a readback of the caustic RT;
  - `setBackground(url) => Promise`;
  - `setWaterTime(t)` (kept).

Steps:
- [ ] **Step 1:** Write the failing unit tests.
  - `gradientMap(0)` → `#060A2B`; `gradientMap(.5)` → `#1B38F0`; `gradientMap(.9)` → `#FCFEFE`; `gradientMap(.3)` → `#060A2B` (constant steps, no blend).
  - `steppedTime(1.01) === steppedTime(1.15)`; `steppedTime(1.01) !== steppedTime(1.18)`.
  - `warpUv([.5,.5], 0)` stays inside [.02, .98] in both axes.
  - `causticMask1(.5, .95) === 1`; `causticMask1(.5, .4) === 0`.
  - `causticMask2(.775, .78) > .5`; `causticMask2(.2, .5) === 0`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (the module is missing).
- [ ] **Step 3:** Implement the module. Mirror it in the shaders, then wire the passes:
  1. **bgRT** (⅓ res): warp → gradient map → tint mix.
  2. **causticRT** (⅓ res): R = caustic 1, G = caustic 2, each `step(cut, mask − |p1−p2|)` from two scrolling value-noise samples at `steppedTime`. Velocities (0, −.07)/(0, .1) and scales .5/(1, 4) for caustic 1; (0, −.1)/(0, .25) and 1/(1, 2) for caustic 2.
  3. **blurMat:** separable 7-tap Gaussian (σ 1.4) on both RTs.
  4. **stackMat** → `waterRT` (full res): `bg + c1·#54EDEA·.25 + c2·#96E3EF·.47`, then the dark gradient (normal blend), then the light gradient (additive).
  - The source image defaults to a code-drawn placeholder room (`drawPlaceholderRoom(ctx, w, h)`: window pillars, desk and shelf blocks in grays). `?bg=<url>` overrides it.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Add the checks.
  - **`causticband`:** read back the caustic RT at t = 1, 2.5 and 4. The share of lit caustic pixels with v < .5 must be ≤ .02, and the share with v > .66 must be ≥ .05.
  - **`stepped`:** `setWaterTime(1.01)` and `(1.15)` give identical caustic RTs; `(1.01)` and `(1.18)` differ.
  - **`throughwater`:** settle, then take the ID pass. For DARK pixels whose 3×3 neighbors are all DARK, the rendered color equals the `waterRT` pixel × `mix(1, #3048C8, .65)` within ±6 per channel, for ≥ 95 % of them.
  - Run all three on both models at item 0 and item 4. Expected: `ok:true`.
- [ ] **Step 6:** Chrome check on Makoto items 0 and 4. Compare against the Acerola still t=143 (spec §1 table): bright cyan only near the top, the room faintly readable, a calm deep blue below.
- [ ] **Step 7:** Commit `feat(water): P3R layered water stack, caustics only at the surface`.

### Task 2 (A2): Split the backdrop into the white shape and the type layer
**Files:** Modify `hero.js` (`drawBackdrop` → `drawPanel` + `drawType`, two canvas textures, composite order) and `check/checks.js` (`crisp` covers both canvases and the ⅓ RTs).

**Interfaces:** Produces `__hero.backdropSize()`, which now returns `{panel:[w,h], type:[w,h], third:[w,h]}`.

- [ ] **Step 1:** Extend `crisp`:
  - panel and type equal the buffer size;
  - `third` equals `ceil(buffer / 3)`;
  - all of them still hold after the iframe resize.
  - Run it in Chrome. Expected: FAIL (`type` missing).
- [ ] **Step 2:** Implement. The composite order becomes: water → panel (+ ghost, Task A3) → type → character.
- [ ] **Step 3:** Run `crisp` on both models in Chrome. Expected: `ok:true`.
- [ ] **Step 4:** Commit `refactor(backdrop): separate the white shape from the type layer`.

### Task 3 (A3): The character's shadow lands only on the white shape (spec §1 layer 10)
**Files:** Modify `hero.js` (the ghost term `*= panel.a`; delete the lavender-on-blue branch) and `check/checks.js` (add `shadowonly`).

**Interfaces:** Produces `__hero.setGhost(op: number)`.

- [ ] **Step 1:** Add check `shadowonly`.
  - Composite at ghost opacity .5 and at 0. Pixels that differ, with panel alpha < .02, must be 0.
  - Pixels that differ, with panel alpha > .98, must be > 0.
  - Run on Makoto item 0 (ghost over the panel edge). Expected: FAIL (the ghost tints the water today).
- [ ] **Step 2:** Implement. The ghost color on white is `col·(.74,.76,.82)` (v2), now applied only where `panel.a > 0`.
- [ ] **Step 3:** Run `shadowonly` on both models at items 0 and 4. Expected: `ok:true`.
- [ ] **Step 4:** Commit `fix(composite): the character shadow falls only on the white shape`.

---

## Phase B: Blender scenes (poses, cameras, props)

### Task 4 (B0): Tooling (stop point: the user runs the install)
**Files:**
- Create `blender/README.md` (install, run, telemetry rules) and `blender/lib/common.py` (scene reset, render preview, glTF export helpers).
- Create `.mcp.json` (project scope) running `uvx blender-mcp==2.3.1` with env `BLENDER_MCP_DISABLE_TELEMETRY=true`, `DISABLE_TELEMETRY=true`.

- [ ] **Step 1:** The user runs `! pkg blender`. Verify with `blender -b --version`. Expected: Blender 4.x or newer.
- [ ] **Step 2:** Install the add-on from the reviewed clone (`addon.py`, MIT, v2.3.1). Read its diff against the reviewed copy first if the version differs. Turn telemetry consent off in the preferences.
- [ ] **Step 3:** Check that the `get_scene_info` MCP call answers. Also check that `blender -b -P blender/lib/common.py -- --selftest` renders a 256 px PNG. Expected: both work.
- [ ] **Step 4:** Commit `chore(blender): headless scene scripts and pinned blender-mcp`.

### Task 5 (B1): The P3R Makoto model in the prototype
**Files:**
- Create `blender/import_makoto.py`: the FBX goes in; the outputs are a cleaned rig, materials named by part, and `models/private/makoto-p3r/makoto.glb`.
- Create `models/rolemaps/makoto-p3r.json`: roles by material name.
- Modify `src/models.js`: add the key `makoto-p3r`.
- Modify `test/models.test.mjs`.

**Interfaces:** `resolveModel('makoto-p3r') => {kind:'gltf', url:'models/private/makoto-p3r/makoto.glb', sdf:'models/private/makoto-p3r/face-sdf.png', roles:'models/rolemaps/makoto-p3r.json'}`.

- [ ] **Step 1:** Write a failing test: `resolveModel('makoto-p3r')` returns the shape above. Run `npm test`. Expected: FAIL.
- [ ] **Step 2:** Extract `Makoto Yuki.zip` into `models/private/src/makoto-yuki/`, a new empty directory. Run `blender -b -P blender/import_makoto.py`. Expected: `makoto.glb` exists and has the humanoid bones the adapter needs (`humanBonesFrom` finds hips, spine, head, both arms and legs).
- [ ] **Step 3:** Implement the key and the role map. Generate the face SDF (`?model=makoto-p3r&tool=face-sdf&save=1`).
- [ ] **Step 4:** Run `npm test`. Then run `smoke`, `flat`, `flatlit`, `nose` headless and `face` in Chrome on `model=makoto-p3r&item=4`. Expected: all `ok:true`.
- [ ] **Step 5:** Commit `feat(model): P3R Makoto via Blender import (files stay private)`. Only the scripts, the role map and the key are committed.

### Task 6 (B2): Per-menu poses and cameras authored in Blender
**Files:**
- Create `blender/scenes/<scene>.py` for each of the six scenes, plus `blender/build_scenes.py`. The builder runs all six, renders a preview each to `blender/out/<scene>.png` (git-ignored), and exports `models/private/makoto-p3r/scenes.glb`.
- Modify `hero.js`: load `scenes.glb`; on `menu:select`, cut to the action `menu_<item>` and the camera `cam_<item>`. The `P` poses remain only for the sample VRM.
- Modify `check/checks.js`: add `framing`.

**Interfaces:**
- `scenes.glb` holds actions `menu_0`…`menu_5` (looping idle, 2–4 s) and cameras `cam_0`…`cam_5`.
- Camera vertical fov is `GODOT_FOV_Y` (0.8819848 rad), unless a scene sets its own.

- [ ] **Step 1:** Add check `framing`. For each item:
  - the projected head bone is inside the viewport with a 4 % margin;
  - the character's screen bbox does not overlap the menu column (x > .55 of the frame) by more than 10 % of its area;
  - for Archive (Equip), the bbox height is ≤ 45 % of the frame.
  - Run on `model=makoto-p3r`. Expected: FAIL (no scenes yet).
- [ ] **Step 2:** Author each scene through blender-mcp (pose bones with IK targets, place the camera, screenshot, iterate). Write the result into its script; the script is the truth. The author reviews the six preview PNGs before export.
- [ ] **Step 3:** Run `framing` on all six items. Chrome check of each item against the author's images 27–33.
- [ ] **Step 4:** Commit `feat(scenes): per-menu poses and cameras from Blender`.

### Task 7 (B3): Props (our own models)
**Files:**
- Create `blender/props/<prop>.py` for: a sidearm-shaped "evoker" stand-in, an MP3 player with an earphone cable, a necktie, a school chair (×2), tarot-like cards (own face design), and a mirror shard. All are built from primitives in code.
- Modify `blender/build_scenes.py`: parent the props to the hand bones or animate them (falling chair, falling cards, floating MP3 and tie).
- Modify `hero.js`:
  - prop roles come from material names `LIGHT_*`, `DARK_*`, `INK_*`;
  - the mirror shard gets a `mirrorRT`: a second camera renders the sample VRM's face into it, flat-shaded with the same pipeline, then flipped.

**Interfaces:** Produces `__hero.mirrorPixels() => {px, w, h}`.

- [ ] **Step 1:** Add check `props`. On items 0, 1, 2, 3 and 4 the role pass must contain a prop object id (debug mode 3 colors props). On item 1, `mirrorPixels()` must be non-empty with a FACE share > .2. Expected: FAIL.
- [ ] **Step 2:** Build the props and wire them.
- [ ] **Step 3:** Run `props` and `framing`. Expected: `ok:true`. Chrome check of the five scenes.
- [ ] **Step 4:** Commit `feat(scenes): props, falling chair and cards, the mirror shard`.

---

## Phase C: Confetti, bubbles and transitions

### Task 8 (C1): Confetti near the character (spec §1 layer 13)
**Files:**
- Modify `hero.js`: replace `drawShards` with `drawConfetti`. Pieces are gradient-filled polygons, additive (`globalCompositeOperation='lighter'`), spawned from character pixels. On About they spawn only below the waist (hips bone y).
- Modify `check/checks.js`: add `confetti`.

- [ ] **Step 1:** Add check `confetti`.
  - After 2 s, ≥ 80 % of confetti centers lie within 12 % of the frame width from a character pixel.
  - On About, ≥ 90 % lie below the projected hips.
  - Expected: FAIL.
- [ ] **Step 2:** Implement, then run it. Expected: `ok:true`.
- [ ] **Step 3:** Commit `feat(fx): additive confetti near the character`.

### Task 9 (C2): Splash, bubbles and the blot / double-circle transitions (spec §3)
**Files:**
- Create `src/transitions.js` and `test/transitions.test.mjs`.
- Create `src/splash.js`: 10 procedural splash frames (noise blobs plus bubble rings, our own design) rendered to canvases at load.
- Modify `hero.js`: `compMat` uniforms `blot`, `circles`, `splashFrame`. Triggers: load / open, `menu:confirm`, and a new `menu:back`.
- Modify `index.html`: emit `menu:back` on Escape / B / right-click.
- Modify `check/checks.js`: add `blot` and `still`.

**Interfaces:** `transitionState(kind: 'open'|'enter'|'back', ms, {reduce}) => {frame: -1..9, blot: 0..1, circles: 0..1, bubbles: 0..1, fade: 0..1, done}`.
- `open`: frames 0–9 at 50 ms each, then done at 500 ms.
- `enter`: blot 0→1 over 270 ms; the second (scaled, `rgb·(.25,.5,1)`) blot starts at 60 ms and runs 1.4× faster.
- `back`: circles 0→1 over 300 ms, then a bubble burst `bubbles` 1→0 over 600 ms (the author's "bubbles on return").
- With reduce: only a fade over 100 ms; frame, blot, circles and bubbles stay 0.

Steps:
- [ ] **Step 1:** Write the failing tests.
  - `transitionState('open', 120).frame === 2`; `('open', 520).done`.
  - `('enter', 135).blot` is in (.4, .6).
  - `('back', 450).bubbles > .5`.
  - `('enter', 50, {reduce:true}).blot === 0`, and its `fade` is in (0, 1).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the module, the splash frames and the shaders.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Add the checks.
  - **`blot`:** at 135 ms after confirm, > 40 % of the left half is navy-dominant.
  - **`still`** (with `RM=1`): two composites 500 ms apart are identical.
  - Expected: both `ok:true`.
- [ ] **Step 6:** In Chrome, record a GIF of open → select → confirm → back. Compare it against the v3 strips `open_menu.png` / `to_equip.png`.
- [ ] **Step 7:** Commit `feat(transitions): splash frames, blot, double circle and return bubbles`.
