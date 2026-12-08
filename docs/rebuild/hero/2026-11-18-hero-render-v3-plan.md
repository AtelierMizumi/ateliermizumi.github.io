# Hero Render v3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the four gaps the author found in v2 (water not laid over the jacket, shaded white cloth, soft name, no nose/blush), then add the two P3R transitions.

**Architecture:**
- Same prototype and harness as v2 (`check/run.sh`, `debugRoles`, `renderOnce`, `settle`).
- Shader changes stay in `hero.js`. New pure logic goes into small `src/` modules with node tests.
- Every visual step is checked both headless and in the real Chrome through the extension.

**Tech Stack:** three 0.180.0, @pixiv/three-vrm 3.5.5, `node --test`, headless Chrome, the Claude in Chrome extension.

**Spec:** `docs/rebuild/hero/2026-11-18-p3r-video-analysis-v3.md` (sections 1–5). The v2 plan and ledger stay valid where this plan does not override them.

## Global Constraints
- Project `~/Projects/Experiments/atelier-hero-vrm`, branch `render-v2` (continue on it; local only, never pushed).
- Makoto files remain local-only in `models/private/` and are never committed or published.
- Colors are raw sRGB.
  - Pink blush `#FF8FB8` at 45 %.
  - Nose tint: from cyan `#62E6FF` to pink `#FF8FB8`.
  - Navy blot `#061A6E`.
- **White cloth, hands and body skin are unlit** (no light dependence). Only the face is shaded.
- Every check runs on both `item=…` (sample) and `model=makoto&item=…`. Visual steps are also checked in real Chrome.

## Review Focus
1. **Water strength vs the white panel:** a jacket over the white layer must still read as deep blue (it samples the water RT, never the backdrop). Task 1 check `waterflow` on makoto item 1 (jacket over white).
2. **The nose term on the sample VRM:** its face is very flat, so the mask must not light up the whole face. Task 4 check `nose` caps the nose-tinted share of face pixels at ≤ 25 %.
3. **Blush on a face texture without red:** it must yield no blush, not a pink face. Task 4 unit test `blushMask` on a neutral color returns 0.
4. **Resize:** after a window resize the backdrop must be redrawn at the new size. Task 3 check `crisp` resizes the iframe.
5. **Reduced motion:** the transitions become a 100 ms crossfade, never a moving splash or blot. Task 5 unit test `transitionState(…, {reduce:true})`.

---

### Task 1: The water runs through see-through parts (spec §1)
**Files:** Modify `hero.js` (DARK and outer-HAIR branches; a `setWaterTime` hook), `check/checks.js` (add `waterflow`).
**Interfaces:** Produces `__hero.setWaterTime(t: number)`, which sets the water uniform and re-renders the water RT on the next `renderOnce`.
- [ ] **Step 1:** Add check `waterflow`.
  - Settle, take the ID pass, then render at water times t=1 and t=4.
  - `changedShare` = DARK pixels that differ / DARK pixels.
  - `contrast` = the 5–95 % luma spread inside DARK at t=1.
  - Pass when `changedShare ≥ .2` and `contrast ≥ .12`.
  - Run it on `model=makoto&item=1` and `item=5`. Expected: FAIL (v2 halves the water).
- [ ] **Step 2:** Change the branches.
  - DARK: `col = wtr * mix(vec3(1.), darkTint, darkTintAmt)`, with `darkTint` = `#3048C8` normalized and `darkTintAmt` .65, then a cyan edge.
  - Outer HAIR: the same, with `darkTintAmt` .8.
  - Remove `dLit` from both.
- [ ] **Step 3:** Run `waterflow` and `flat` on both models. Expected: both `ok:true`.
- [ ] **Step 4:** Chrome check on makoto items 0, 1 and 4: the caustic net must continue across the jacket.
- [ ] **Step 5:** Commit `feat(render): see-through parts multiply the live water`.

### Task 2: White cloth, hands and body skin are flat (spec §2)
**Files:** Modify `hero.js` (the SKIN/LIGHT branch), `check/checks.js` (replace `lit` with `flatlit`).
- [ ] **Step 1:** Add check `flatlit`.
  - `lightDiff(hero, ['LIGHT','SKIN'])`, then `changed === 0`, and no LIGHT/SKIN pixel with luma < .93 except line pixels (the `lineCol` match ±8).
  - Run it on `item=4` and `model=makoto&item=4`. Expected: FAIL.
- [ ] **Step 2:** Implement.
  - LIGHT and body SKIN (`face == 0`): `col = cLit`; painted lines become `lineCol`; LIGHT keeps the cyan rim.
  - Delete the shade ramp, `cShirtCore` and `shadeShiftLight`.
  - The face path is unchanged (Task 4 builds on it).
- [ ] **Step 3:** Run `flatlit` on both models, plus `flat`, `hair` and `face`. Expected: all `ok:true`.
- [ ] **Step 4:** Commit `feat(render): white cloth and skin are unlit`.

### Task 3: Crisp backdrop typography (spec §4)
**Files:** Modify `hero.js` (`drawBackdrop`, layout), `check/checks.js` (add `crisp`).
**Interfaces:** Produces `__hero.backdropSize() => [w, h]`.
- [ ] **Step 1:** Add check `crisp`.
  - Pass when `backdropSize()` equals the drawing-buffer size.
  - Then resize the iframe to 900×700, wait 300 ms, and require that it equals the new size.
  - Expected: FAIL (half size).
- [ ] **Step 2:** Implement.
  - Draw at the full `res` size, and scale fonts and polygons by `res.y`.
  - Use `NearestFilter` with no mipmaps.
  - Redraw on every `layout()`.
- [ ] **Step 3:** Run `crisp` on both models. Expected: `ok:true`. In Chrome, zoom 2× on "MINH": the edges must be sharp.
- [ ] **Step 4:** Commit `fix(backdrop): draw the giant type at full resolution`.

### Task 4: Nose and blush on the face (spec §3)
**Files:**
- Modify `src/faceshell.js` (store `normalOrig`), `hero.js` (`normalOrig` attribute + face terms).
- Create `src/facepaint.js` + `test/facepaint.test.mjs`.
- Modify `check/checks.js` (add `nose`).

**Interfaces:**
- `applyFaceShell` also writes `geometry.attributes.normalOrig` (a copy of the input normals) before blending.
- `blushMask(r, g, b) => number`: `smoothstep(.08, .2, r - g) * smoothstep(.35, .6, r)`, with values in 0..1.
- `noseMask(dShell, dOrig) => number`: `smoothstep(.05, .25, dShell - dOrig)`.
- The shader mirrors both functions:
  - `nose = noseMask(dot(nShell, L), dot(nOrig, L))`;
  - `col = mix(col, mix(cyan, pink, .6), nose * .55)`;
  - `col = mix(col, pink, blush * .45)` on the face only, applied after the SDF / band.

Steps:
- [ ] **Step 1:** Write failing tests.
  - `applyFaceShell` keeps the original normals in `normalOrig`, equal to the input.
  - `blushMask(.9, .6, .6) > .5`; `blushMask(.8, .8, .8) === 0`.
  - `noseMask(.6, .2) > .9`; `noseMask(.5, .5) === 0`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the module, the attribute and the shader terms.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Add check `nose`.
  - Within FACE pixels, `pinkShare` (r > b + 30 and r − g > 40) must be in (0, .25].
  - The nose-tinted pixels must change between lights at yaw ±60.
  - Run it on both models at item 4. Expected: `ok:true`.
- [ ] **Step 6:** Chrome zoom on the makoto face at items 0 and 4, compared with `v3/face_root.png` and `v3/face_equip.png` (the cyan nose drop and the pink cheek).
- [ ] **Step 7:** Commit `feat(face): soft nose shadow and texture-driven blush`.

### Task 5: Splash and blot transitions (spec §5)
**Files:**
- Create `src/transitions.js` + `test/transitions.test.mjs`.
- Modify `hero.js` (`compMat` uniforms `splash` and `blot`; trigger on load and on `menu:confirm`), `check/checks.js` (add `blot`).

**Interfaces:** `transitionState(kind: 'open'|'enter', ms: number, {reduce}) => {splash: 0..1, blot: 0..1, fade: 0..1, done: boolean}`.
- `open`: the splash runs 0→1 over 260 ms, then the character cuts in.
- `enter`: the blot runs 0→1 over 270 ms.
- With reduce: only a fade over 100 ms.

Steps:
- [ ] **Step 1:** Write failing tests.
  - `transitionState('enter', 135).blot` is between .4 and .6.
  - `transitionState('enter', 300).done === true`.
  - `transitionState('open', 0).splash === 0`.
  - `transitionState('enter', 50, {reduce:true}).blot === 0`, and its `fade` is between 0 and 1.
- [ ] **Step 2:** Implement and wire the shaders.
  - **splash:** threshold noise blobs + bubble rings in cyan `#BFF4FF`.
  - **blot:** a noisy circle centered at (−0.2, 0.5) whose radius grows with `blot`, with a navy multiply inside.
- [ ] **Step 3:** Run `npm test`, then add check `blot`: after `menu:confirm`, at 135 ms, more than 40 % of the left half of the screen is navy-dominant. Expected: PASS.
- [ ] **Step 4:** Chrome: record a GIF of open → confirm, and compare against the strips `v3/open_menu.png` and `v3/to_equip.png`.
- [ ] **Step 5:** Commit `feat(transitions): water splash on open and navy blot on enter`.
