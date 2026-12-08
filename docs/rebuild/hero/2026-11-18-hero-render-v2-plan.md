# Hero Render v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load the reference Makoto model with the original menu camera and animation, then rebuild the character shading to match P3R's rules:
- see-through parts are unshaded;
- hair is dark outside and light inside;
- lit parts use a hue-shifted toon ramp;
- the face uses shell normals and an SDF shadow;
- eyes and brows show through the fringe;
- outline width varies per vertex.

**Architecture:**
- Pure logic moves out of `hero.js` into small ES modules under `src/`, unit-tested with `node --test`: role mapping, ellipsoid fit and normal blend, distance transform and SDF combine, light → threshold.
- Shader behavior is verified in headless Chrome by a check page that renders a **role-ID pass** and compares frames under two light directions, printing JSON.
- A one-off tool page generates the face SDF PNG per model.

**Tech Stack:** three 0.180.0, @pixiv/three-vrm 3.5.5, plain ES modules, `node --test`, headless `google-chrome-stable` (swiftshader), Python 3 for decoding check output.

**Spec:** `docs/rebuild/hero/2026-11-18-toon-shading-research.md` (section C), with `2026-11-18-p3r-menu-teardown.md` §8.
**Reference project:** [Ultipuk/persona_3_reload_pause_menu](https://github.com/Ultipuk/persona_3_reload_pause_menu) @ `fae05b6` (clone: `~/.claude/jobs/b55ae4aa/tmp/research/persona_3_reload_pause_menu`).
- It provides `assets/models/makoto.gltf` (+ `.bin`, `makoto_p3hero.png`): one mesh and one material; a 65-bone Mixamo rig; 19 morphs (`vrc.blink_left/right`, `vrc.lowerlid_*`, `vrc.v_*` visemes).
- Animations: `UI_MAIN_fall` and `UI_MAIN_swing-loop`, 8 s each. Godot plays the fall, then the swing after 0.4 s.
- A glTF camera at (0, 0, 0.71) with `yfov` 0.8819848 rad.
- Godot places the root with rotation Y +15° and offset (−0.1, 0, −0.02), in a 1920×1080 SubViewport (`stretch=canvas_items`, `aspect=expand`, container anchored left at full height).

## Global Constraints

- Project root: `~/Projects/Experiments/atelier-hero-vrm/` (all paths below are relative to it). Served at `http://127.0.0.1:8791/`.
- Versions are fixed: `three@0.180.0`, `@pixiv/three-vrm@3.5.5`. Add no new runtime dependency.
- Palette (sRGB hex, written raw because the RT pipeline is sRGB end to end):
  - void `#030A2A`, navy `#061A6E`, deep `#0A2BB0`, sea `#1D7BFF`, cyan `#62E6FF`, paper `#F7FBFF`, ink `#05060F`.
  - skin shade `#B9E4FA`, shirt shade `#9CC4F2`, cloth `#1A2FB0`, line `#1B2A6B`.
- **See-through roles (DARK, outer HAIR) must not change with the light direction. Zero tolerance in the check.**
- Model credit stays on the page: "VRM1_Constraint_Twist_Sample © pixiv Inc. · VRM Public License 1.0".
- The commit steps assume the user has approved `git init` in this folder (Task 0). No remote, no push.
- Query flags that keep working: `?item=0..5`, `?probe`, `?model=`, `?tops=`, `?shot`. New: `?model=makoto` and `?cam=godot|preset`.
- **Makoto files are third-party IP (Atlus character; Sketchfab upload by harper6202 labeled CC-BY, from *Persona 3 Dancing*).**
  - Use them locally only. They live in `models/private/makoto/`, which is git-ignored.
  - Never commit, publish or put them in an artifact.
  - Page credit while loaded: "Makoto model: harper6202 (Sketchfab), via Ultipuk/persona_3_reload_pause_menu. Local test only."
- **Every visual step is verified twice:**
  - (1) the headless check or `shot.sh`;
  - (2) the real Chrome through the Claude extension (`tabs_context_mcp` → navigate `http://127.0.0.1:8791/?…` → screenshot + `zoom` on the face), at two window shapes: the current window (~942×867) and 16:9 (resize with `mcp__claude-in-chrome__resize_window` to 1600×900).
  - A step is done only when both agree.

## Review Focus

1. **A model without `Face_00_SKIN` or without an SDF PNG** (the author's own VRoid export before running the tool): it must render with fringe band + shell normals and no console error. Task 7 test `face sdf missing → falls back`.
2. **Light from the left vs the right of the face:** the SDF must flip U. Neither side may show the shadow on the wrong half. Task 7 test `threshold flips for negative yaw`.
3. **Hair cards that are single-sided** (no back faces): the inner color must still appear near the nape through depth, not only `gl_FrontFacing`. Task 4 test `inner by depth`.
4. **The upside-down root pose (item 0):** "head space" must come from the head bone's world quaternion, not world up. Otherwise the fringe band and SDF land on the chin. Task 7 check runs on item 0 as well as item 2.
5. **Makoto's rest pose is not a T-pose:** the bone presets authored for the VRM sample tilt the arms wrongly through the normalized humanoid. Task 1 Step 6 compares item 4 on both models in Chrome. If the arms differ by more than ~15°, add a per-model `restOffset` table in `humanoid-map.js` instead of editing the presets.
6. **The outline width texture absent or 1×1:** the outline must fall back to the per-role width and must not vanish. Task 9 test `missing width texture → role width`.

---

### Task 0: Test harness and module split

**Files:**
- Create: `src/roles.js`, `test/roles.test.mjs`, `check/check.html`, `check/run.sh`, `check/decode.py`
- Modify: `hero.js` (import `roleOf`, `subOf` from `src/roles.js`; delete the inline `ROLE_BY_NAME`/`roleOf`); `package.json` (`"scripts": {"test": "node --test test/"}`)

**Interfaces:**
- Produces:
  - `roleOf(name: string, opts?: {tops?: string}) => 'FACE'|'SKIN'|'LIGHT'|'DARK'|'HAIR'|'TEX'|'INK'|'AUTO'`
  - `subOf(name: string) => 0|1|2|3|4|5` (generic, line, iris, eye white, highlight, mouth)
  - `window.__hero.debugRoles(on: boolean)`: swaps every character material for a flat role-ID color (`FACE #ff0000`, `SKIN #ff8000`, `LIGHT #ffff00`, `DARK #0000ff`, `HAIR #00ff00`, `TEX #ff00ff`, `INK #000000`). Outlines are hidden; the composite runs with `burn = 0` and `ghostOp = 0`.
  - `window.__hero.renderOnce(lightDir: [x,y,z]) => Promise<Uint8Array>`: renders one frame and returns the RGBA pixels of `charRT`.
  - `check/run.sh <check-name> [query]`: prints that check's JSON verdict to stdout.

- [ ] **Step 1: Init git (after the user's OK), ignore `node_modules/`, commit the current prototype as the baseline**
- [ ] **Step 2: Write the failing test** `test/roles.test.mjs`:
  - `roleOf('Face_00_SKIN')==='FACE'`, `roleOf('Body_00_SKIN')==='SKIN'`, `roleOf('Hair_00_HAIR')==='HAIR'`, `roleOf('HairBack_00_HAIR')==='HAIR'`
  - `roleOf('Tops_01_CLOTH')==='AUTO'`, `roleOf('Tops_01_CLOTH',{tops:'DARK'})==='DARK'`, `roleOf('Bottoms_01_CLOTH')==='DARK'`, `roleOf('Necktie_00_CLOTH')==='INK'`
  - `subOf('FaceEyeline_00_FACE')===1`, `subOf('EyeIris_00_EYE')===2`, `subOf('EyeWhite_00_EYE')===3`, `subOf('EyeHighlight_00_EYE')===4`, `subOf('FaceMouth_00_FACE')===5`
- [ ] **Step 3: Run `npm test`.** Expected: FAIL, cannot find `src/roles.js`.
- [ ] **Step 4: Implement `src/roles.js`.** Move the regex table out of `hero.js` unchanged, then add `/Tie/i` and `/Necktie/i` to INK before the CLOTH rules.
- [ ] **Step 5: Run `npm test`.** Expected: PASS.
- [ ] **Step 6: Build the check harness.**
  - `check/check.html?c=<name>` loads `../index.html?shot&<query>` in an iframe.
  - When the iframe raises `hero:ready`, it runs the named check from `check/checks.js`.
  - It writes the result JSON into `<pre id=out>`.
  - `run.sh` runs `google-chrome-stable --headless=new --virtual-time-budget=20000 --dump-dom` and pipes the DOM into `decode.py`, which prints the `<pre>` content.
  - First check, `smoke`, returns `{ok:true, roles:{...counts of role pixels}}`.
- [ ] **Step 7: Run `check/run.sh smoke`.** Expected: JSON with `"ok": true` and nonzero `HAIR`, `FACE`, `DARK` counts.
- [ ] **Step 8: Commit** `chore: split roles module, add node tests and role-ID check harness`.

### Task 1: Makoto adapter (glTF without VRM) and UV role map

**Files:**
- Create: `src/humanoid-map.js`, `src/rolemap.js`, `models/private/makoto/rolemap.json`, `test/humanoid-map.test.mjs`, `test/rolemap.test.mjs`, `.gitignore` entry `models/private/`
- Modify: `hero.js` (model loader branch: VRM, or plain glTF + adapter; the role comes from a texture when a role map exists)

**Interfaces:**
- Consumes: `roleOf`/`subOf` (Task 0), `debugRoles` (Task 0).
- Produces:
  - `MIXAMO_TO_VRM: Record<string,string>`, e.g. `Hips→hips`, `Spine→spine`, `Chest→chest`, `Neck→neck`, `Head→head`, `LeftArm→leftUpperArm`, `LeftForeArm→leftLowerArm`, `LeftHand→leftHand`, `LeftUpLeg→leftUpperLeg`, `LeftLeg→leftLowerLeg`, `LeftFoot→leftFoot`, `LeftToeBase→leftToes`, `LeftShoulder→leftShoulder`, `LeftHandIndex1..3→leftIndexProximal/Intermediate/Distal` (same for Middle, Ring, `Pinky→Little`, `Thumb1..3→ThumbMetacarpal/Proximal/Distal`), `LeftEye→leftEye`, and the mirrored `Right*`.
  - `buildHumanoid(VRMHumanoid, root: THREE.Object3D) => VRMHumanoid`: called as `new VRMHumanoid(bones, {autoUpdateHumanBones: true})`. The existing pose code (`getNormalizedBoneNode`) works unchanged.
  - `EXPRESSION_MAP = {blink: ['vrc.blink_left','vrc.blink_right'], blinkLeft: ['vrc.blink_left'], blinkRight: ['vrc.blink_right'], aa: ['vrc.v_aa'], oh: ['vrc.v_oh'], ee: ['vrc.v_ee']}`.
  - `makeExpressionShim(mesh) => {setValue(name, v), update()}`. Names that are not in the map (sad, relaxed, …) are a no-op.
  - `rolemap.json`: `{size:[1024,512], rects:[{role, sub?, x, y, w, h}]}` in texture pixels (y down), read from the `makoto_p3hero.png` atlas:
    - **DARK**: jacket `0,0,325,245`; trousers and inner jacket `160,245,165,267` and `325,125,187,240`; shoes `325,365,187,147`
    - **LIGHT**: shirt `0,245,160,267`
    - **INK**: tie `50,0,45,68`
    - **SKIN**: hands `325,0,187,125`
    - **HAIR**: `512,0,512,255`
    - **TEX sub 2** (iris): `512,255,128,64`
    - **FACE**: `768,255,256,257`
    - **TEX sub 1** (brow / lash strips on the face sheet): `820,255,204,30`
    - Fill these values in from the atlas, then **correct them against the debug-roles view**.
  - `bakeRoleTexture(THREE, json) => THREE.DataTexture` (RGBA8, nearest filtering, no mipmaps): R = role index (0–6, as in `ROLE`), G = `sub * 40`.
  - Shader: when the uniform `useRoleMap` is 1, `role` and `sub` are read from `texture2D(roleMap, vUv0)` instead of the uniforms.
  - Model credit line from Global Constraints shown while `model=makoto`.

- [ ] **Step 1: Copy the Makoto files** from the clone into `models/private/makoto/` and add `models/private/` to `.gitignore`. Run `git check-ignore models/private/makoto/makoto.gltf`. Expected: the path is printed.
- [ ] **Step 2: Write failing tests.**
  - `MIXAMO_TO_VRM.LeftForeArm==='leftLowerArm'`, `MIXAMO_TO_VRM.RightHandPinky3==='rightLittleDistal'`, `MIXAMO_TO_VRM.LeftHandThumb1==='leftThumbMetacarpal'`.
  - All 54 VRM names the sample model uses (except `upperChest`) are values of the map.
  - `roleAtPixel(json, 60, 10)==='INK'`, `roleAtPixel(json, 600, 100)==='HAIR'`, `roleAtPixel(json, 900, 400)==='FACE'`. Later rects win over earlier ones (the tie is inside the jacket).
- [ ] **Step 3: Run `npm test`.** Expected: FAIL.
- [ ] **Step 4: Implement `src/humanoid-map.js` and `src/rolemap.js`, then wire the loader.** For a glTF without `userData.vrm`:
  - build the humanoid and the expression shim;
  - use one `makeCharMat` with `useRoleMap=1`;
  - outline clones as before;
  - no spring bones (the model has none).
- [ ] **Step 5: Run `npm test`.** Expected: PASS. Then `check/run.sh smoke "model=makoto&item=2"`. Expected: `ok:true` and every role count is nonzero.
- [ ] **Step 6: Chrome check.** Open `?model=makoto&item=2&debug=roles` in the extension tab and zoom into the jacket, shirt, tie, face and hair. Adjust the `rolemap.json` rects until no region bleeds; repeat the screenshot after every change. Then run without `debug=roles`.
- [ ] **Step 7: Commit** `feat(model): load the Makoto glTF through a Mixamo→VRM humanoid adapter and UV role map` (the commit contains code and `rolemap.json` only; `git status` must not show `models/private/`).

### Task 2: Camera and viewport fidelity (Godot reference)

**Files:**
- Create: `src/viewport.js`, `test/viewport.test.mjs`
- Modify: `hero.js` (`layout()`, `cameraGoal()`, root menu item uses the authored animation)

**Interfaces:**
- Consumes: the Makoto loader (Task 1).
- Produces:
  - `godotFrame(winW, winH) => {x, y, w, h, fovY}`: the 16:9 reference frame from Godot's `canvas_items` + `expand` stretch.
    - When the window is wider than 16:9, the frame height equals the window height, width = height·16/9, `x = 0` (anchored left), and the rest of the width shows only water.
    - When it is narrower, the frame width equals the window width and the height expands.
    - `fovY = 0.8819848` rad in both cases (Godot Camera3D keeps height).
  - `?cam=godot` (default for `model=makoto` on item 0):
    - camera at (0, 0, 0.71), looking −Z, with the glTF camera's `yfov`;
    - Makoto root at rotation Y +15° and position (−0.1, 0, −0.02);
    - `AnimationMixer` plays `UI_MAIN_fall` once, then crossfades (0.2 s) into `UI_MAIN_swing-loop` after 0.4 s;
    - the bone presets are **not** applied on item 0.
  - `?cam=preset`: the existing per-item presets. Items 1–5 always use presets; on Makoto they go through the Task 1 humanoid.
  - Character render: a renderer scissor/viewport set to `godotFrame`, so the canvas outside the frame keeps the water/backdrop.

- [ ] **Step 1: Write failing tests.**
  - `godotFrame(1920,1080)` → `{x:0,y:0,w:1920,h:1080}`.
  - `godotFrame(2560,1080)` → `w:1920, h:1080, x:0`.
  - `godotFrame(942,867)` → `w:942`, `h:867`, `fovY` 0.8819848.
  - `godotFrame(1080,1920)` → `w:1080`, `h:1920`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement and wire.** Keep the `menu:select` cut transition. Going from item 1–5 back to item 0 replays the fall.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Reference comparison.**
  - Extract 1280×720 frames t=2.5 s and t=145.5 s from `yt/menu/4d6x1CIgLSc.mp4`.
  - Resize the extension's Chrome window to 1280×720 and open `?model=makoto&item=0&cam=godot`.
  - Take a screenshot 2.5 s after load, and place it side by side with the reference: `ffmpeg hstack` into `/tmp/v2-cam-compare.png`.
  - Pass when the face sits within ±5 % of frame width/height of the reference's face position. The head points down-left and the body enters from the top.
  - Record the measured offsets in the commit message.
- [ ] **Step 6: Second window shape.** Resize the Chrome window to 942×867 and check that the frame is left-anchored and that the face is not cut by the left edge. If it is, note it for the author; do not change Godot's behavior silently.
- [ ] **Step 7: Commit** `feat(camera): reproduce Godot camera and viewport for the root menu`.

### Task 3: See-through parts are unshaded (A1)

**Files:**
- Modify: `hero.js` (charFrag DARK branch; uniforms); `check/checks.js` (add `flat`)

**Interfaces:**
- Consumes: `__hero.debugRoles`, `__hero.renderOnce` (Task 0).
- Produces: check `flat` → `{ok, changedPixels}`. It renders twice with `lightDir` `[-.35,.75,.55]` and `[.8,.2,-.3]` and counts pixels that differ inside the DARK role mask.

- [ ] **Step 1: Add check `flat`.** Run `check/run.sh flat "item=4"`. Expected: `ok:false`, `changedPixels > 0` (v1 shades DARK).
- [ ] **Step 2: Change the DARK branch.**
  - `col = mix(cloth, waterSample * vec3(.55,.62,.95), seeThrough)`, then the rim line `mix(col, rimCol, step2(.80, fres))`.
  - Delete all `ndl` use from the branch.
  - `seeThrough` default `.5`.
- [ ] **Step 3: Run `check/run.sh flat` with `item=4`, `item=0`, and `model=makoto&item=0`.** Expected: `ok:true, changedPixels:0` for all three. Then the Chrome extension check (Global Constraints) on `model=makoto&item=0`.
- [ ] **Step 4: Visual.** Run `./shot.sh /tmp/v2-t1.png 1200,750 14000 "&item=5"`. Expected: the skirt is one flat blue with the water visible, plus a cyan edge.
- [ ] **Step 5: Commit** `feat(render): see-through cloth is unshaded`.

### Task 4: Hair is dark outside, light inside (A2)

**Files:**
- Modify: `hero.js` (HAIR branch, `headC` uniform reuse); `check/checks.js` (add `hair`)

**Interfaces:**
- Consumes: `headC`, `headUp` uniforms (already updated per frame); `flat` check helper.
- Produces: check `hair` → `{ok, outerChanged, innerShare}`.
  - `outerChanged`: HAIR pixels that differ between the two lights; must be 0.
  - `innerShare`: the fraction of HAIR pixels that are light (luma > .6); must be between .08 and .45 on item 2.

- [ ] **Step 1: Add check `hair`.** Run on `item=2`. Expected: FAIL (`outerChanged > 0`).
- [ ] **Step 2: Implement the HAIR branch without lighting.**
  - `inner = !gl_FrontFacing || dot(normalize(vWN), normalize(vWP - headC)) < -.15` (`inner by depth` covers single-sided cards whose normal points at the skull).
  - outer color: `mix(hairDeep #0A2BB0, wtr, seeThrough .35)`.
  - inner color: `mix(cyan #62E6FF, paper, .15)`.
  - Tips: `mix(col, cyan, smoothstep(.85,1.,vUv0.y) * .6)` on outer only. VRoid hair UV v runs root → tip; verify on one frame and flip if reversed.
  - Rim line as DARK.
- [ ] **Step 3: Run the `hair` check on `item=2` and `item=0`.** Expected: `ok:true` for both.
- [ ] **Step 4: Visual.** Run `shot.sh` for `item=0`. Compare against `teardown §8` image 18: deep outer mass, cyan inner layer near the nape and face.
- [ ] **Step 5: Commit** `feat(render): outer/inner hair split without lighting`.

### Task 5: Toon ramp with hue-shifted shade on lit parts (A3, B4)

**Files:**
- Modify: `hero.js` (SKIN/LIGHT branch; uniforms `shadeShift`, `shadeSoft`, `coreShift`, `cCore`); `check/checks.js` (add `lit`)

**Interfaces:**
- Produces:
  - Uniforms per lit material: `shadeShift` (default SKIN `.15`, LIGHT `.05`), `shadeSoft` (`.02`), `coreShift` (LIGHT `-.45`, SKIN disabled `-2`).
  - Check `lit` → `{ok, shadeShare, grayPixels}`.
    - `shadeShare`: the fraction of SKIN+LIGHT pixels in shade on item 4. Must be between .18 and .5.
    - `grayPixels`: shade pixels whose chroma is below .04. Must be 0.

- [ ] **Step 1: Add check `lit`.** Run on `item=4`. Expected: FAIL (`shadeShare < .18` after the v1 "creepy" fix).
- [ ] **Step 2: Implement the lit branch.**
  - `lit = smoothstep(shadeShift - shadeSoft, shadeShift + shadeSoft, ndl + (lum - .75) * detail)`; `col = mix(cShade, cLit, lit)`.
  - Then for LIGHT: `col = mix(cCore, col, smoothstep(coreShift - .02, coreShift + .02, ndl))`, with `cCore` `#6F9BE0`.
  - Shade colors from Global Constraints. The painted-line rule (`lum < .22 → line`) stays.
  - FACE keeps its own path (Task 7).
- [ ] **Step 3: Run the `lit` check on `item=4` and `item=2`.** Expected: `ok:true`.
- [ ] **Step 4: Commit** `feat(render): hue-shifted toon ramp for skin and shirt`.

### Task 6: Face-shell normals in geometry (B1)

**Files:**
- Create: `src/faceshell.js`, `test/faceshell.test.mjs`
- Modify: `hero.js` (after load, call `applyFaceShell` on every mesh with role FACE; remove the sphere mix from charFrag)

**Interfaces:**
- Produces:
  - `fitEllipsoid(positions: Float32Array) => {center:[x,y,z], radii:[a,b,c]}` (axis-aligned in head space, from the min/max of the points, radii scaled by 1.08).
  - `blendFaceNormals(positions: Float32Array, normals: Float32Array, fit, falloff = {inner: .55, outer: .95}) => Float32Array`: each normal is `normalize(mix(n, ellipsoidNormal, w))`, with `w = 1 - smoothstep(inner, outer, r)` and `r` = the normalized ellipsoid radius of the point projected on the XY plane.
  - `applyFaceShell(mesh: THREE.Mesh, headNode: THREE.Object3D, isFace?: (vertexIndex) => boolean) => void`: converts positions to head space, blends, and writes `geometry.attributes.normal` back.
    - On a VRM, all vertices of the FACE mesh count as face.
    - On Makoto (one mesh), `isFace` = the vertex UV lies in a FACE rect of `rolemap.json` (`roleAtPixel`, Task 1).

- [ ] **Step 1: Write failing tests.**
  - `fitEllipsoid` of the 8 corners of the box [-1,1]×[-2,2]×[-.5,.5] → center `[0,0,0]`, radii `[1.08,2.16,.54]`.
  - `blendFaceNormals` at the center point `[0,0,.54]` with normal `[1,0,0]` → `[0,0,1]` (w = 1).
  - A point at `r ≥ .95` keeps its normal unchanged.
  - The output is unit length (±1e-6).
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `src/faceshell.js`, then wire `applyFaceShell` in `hero.js` after `VRMUtils.removeUnnecessaryVertices`.** Skinned positions are taken in bind pose, with the head node world matrix at bind time.
- [ ] **Step 4: Run `npm test`.** Expected: PASS. Then run `check/run.sh smoke "item=2"`. Expected: `ok:true` (no crash).
- [ ] **Step 5: Commit** `feat(render): face-shell normals baked at load`.

### Task 7: SDF face shadow and generator tool (B2, A4)

**Files:**
- Create: `src/sdf.js`, `test/sdf.test.mjs`, `tools/face-sdf.html`, `tools/face-sdf.js`
- Modify: `hero.js` (load `models/<name>.face-sdf.png` if present; FACE branch); `check/checks.js` (add `face`)

**Interfaces:**
- Consumes: `applyFaceShell` (Task 6); `headUp`/`headRight` (current), plus a new `headFwd` uniform computed the same way.
- Produces:
  - `edt(mask: Uint8Array, w: number, h: number) => Float32Array`: Euclidean distance to the nearest 0-pixel (exact two-pass Felzenszwalb).
  - `combineMasks(masks: Uint8Array[], w, h) => Uint8Array`. The masks are ordered from the light at the side (index 0, mostly shadow) to the light in front (last, fully lit). Each pixel's value is `255 * (k + frac) / masks.length`, where k is the last mask in which the pixel is lit and frac is interpolated from the signed distances of masks k and k+1. Result: the standard interpolated face SDF.
  - `faceThreshold(lightHead: [x,y,z]) => {t: number, flip: boolean}`:
    - `yaw = atan2(x, z)`; `t = clamp(abs(yaw) / (PI/2), 0, 1)`.
    - `flip = yaw < 0`.
    - When `z < 0` (light behind), `t = 1` (fully shadowed face).
  - Shader: `float s = texture2D(faceSdf, vec2(flip ? 1.-u : u, v)).r; lit = step(t, s)`. The fringe band from v1 stays on top.
  - Tool `tools/face-sdf.html?model=…`:
    - renders the FACE mesh in UV space (`gl_Position = vec4(uv*2.-1., 0, 1)`) with N·L from the shell normals at 16 yaw steps 0…90°;
    - combines the masks;
    - exposes `window.__sdfDataURL`.
  - `tools/make-sdf.sh <model>` saves it as `models/<model>.face-sdf.png`.
  - Check `face` → `{ok, leftShadow, rightShadow}`: the shadow share of the left and right halves of the face region when lit from yaw +60° vs −60°. Pass when the shaded half swaps.

- [ ] **Step 1: Write failing tests.**
  - `edt` on a 5×1 mask `[1,1,0,1,1]` → `[2,1,0,1,2]`.
  - `combineMasks` of two 4×1 masks `[0,0,1,1]`, `[0,1,1,1]` → pixel 3 = 255, pixel 0 = 0, pixel 1 strictly between pixel 0 and pixel 2.
  - `faceThreshold([1,0,0])` → `{t:1, flip:false}`; `faceThreshold([-1,0,1e-9])` → `flip:true`; `faceThreshold([0,0,1])` → `t:0`; `faceThreshold([0,0,-1])` → `t:1`. This is the `threshold flips for negative yaw` case.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `src/sdf.js`.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Build the tool, then run `tools/make-sdf.sh sample`.** Expected: `models/sample.face-sdf.png` exists, 512×512, with a horizontal gradient visible when opened.
- [ ] **Step 6: Wire the FACE branch in `hero.js`.**
  - Light in head space: `L·headRight`, `L·headUp`, `L·headFwd`.
  - Call `faceThreshold` in JS each frame and pass `t` and `flip` as uniforms.
  - Shade color `#B9E4FA`.
  - **Missing PNG → keep shell N·L.** Test `face sdf missing → falls back`: `check/run.sh smoke "model=models/sample.vrm&nosdf"` must return `ok:true`.
- [ ] **Step 7: Run `check/run.sh face "item=2"` and `check/run.sh face "item=0"`.** Expected: `ok:true` for both. The second one covers the upside-down pose.
- [ ] **Step 8: Commit** `feat(render): SDF face shadow with generator tool`.

### Task 8: Eyes and brows through the fringe (B6)

**Files:**
- Modify: `hero.js` (after the role assignment, clone the TEX sub 1/2 meshes into an overlay group; set stencil on HAIR materials); `check/checks.js` (add `fringe`)

**Interfaces:**
- Produces:
  - HAIR materials: `stencilWrite: true`, `stencilRef: 1`, `stencilZPass: THREE.ReplaceStencilOp`.
  - The overlay clones use: `depthTest: false`, `stencilWrite: true`, `stencilFunc: THREE.EqualStencilFunc`, `stencilRef: 1`, `transparent: true`, a uniform `overlay = 1` that outputs `mix(hairInnerColor, inkLine, .55)` at alpha `.45`, and `renderOrder: 10`.
  - `charRT` needs `stencilBuffer: true`.
  - Check `fringe` → `{ok, visibleUnderFringe}`: the count of overlay-colored pixels inside the HAIR mask on item 2. It must be > 0.

- [ ] **Step 1: Add check `fringe`.** Run on `item=2`. Expected: FAIL (0).
- [ ] **Step 2: Implement the stencil overlay** as specified above, sharing the skeleton the same way as the outline clones.
- [ ] **Step 3: Run `check/run.sh fringe "item=2"`.** Expected: PASS. Run `check/run.sh flat "item=4"`. Expected: still `changedPixels:0`.
- [ ] **Step 4: Commit** `feat(render): brows and lash line show through the fringe`.

### Task 9: Variable outline width (B3)

**Files:**
- Create: `src/outline.js`, `test/outline.test.mjs`
- Modify: `hero.js` (move `makeOutlineMat` into `src/outline.js`; pass the source MToon `outlineWidthMultiplyTexture` and `outlineWidthFactor`)

**Interfaces:**
- Produces:
  - `outlineWidthPx(role: string, factor: number|undefined) => number`. The per-role base widths are FACE .7, SKIN 1.1, LIGHT/DARK/AUTO 1.3, HAIR 1.5, INK 1.0. Scale by `factor/0.0008` clamped to [.5, 2], or use 1 when `factor` is undefined.
  - `makeOutlineMat(THREE, {widthPx, widthTex|null, color, res}) => THREE.ShaderMaterial`. The vertex shader multiplies the width by `texture2D(widthTex, uv).g` when `USE_WIDTH_TEX` is defined. A missing texture, or one that is 1×1, leaves the define off.
  - Color per role: lit roles `#1B2A6B`, see-through roles `#0A1A6E`.

- [ ] **Step 1: Write failing tests.**
  - `outlineWidthPx('HAIR')===1.5`, `outlineWidthPx('FACE', 0.0016)===1.4`, `outlineWidthPx('SKIN', 1)===2.2` (clamped).
  - `makeOutlineMat` with `widthTex:null` has no `USE_WIDTH_TEX` define. This is the `missing width texture → role width` case.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement and wire.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS. Run all checks (`smoke flat hair lit face fringe`) on items 0, 2 and 4, for both the sample VRM and `model=makoto`. Expected: every one `ok:true`.
- [ ] **Step 5: Visual.** Run `shot.sh` for items 0–5 and tile them into `/tmp/v2-sheet.png`. Then compare against teardown §8.1: flat see-through parts, outer/inner hair, SDF face, brows visible under the fringe.
- [ ] **Step 6: Commit** `feat(render): per-vertex outline width from VRoid texture`.
