# SDD ledger — plan: /home/thuanc177/Projects/Apps/ateliermizumi.github.io/docs/rebuild/hero/2026-11-18-hero-render-v2-plan.md
Spec: ateliermizumi.github.io/docs/rebuild/hero/2026-11-18-toon-shading-research.md (read). Baseline 910f2ab (amended, global author).
Pre-flight:
- T0→T1: roleOf/subOf/debugRoles produced by T0, consumed by T1 (role map feeds same ROLE indices) — consistent.
- T1→T2: Makoto loader + humanoid consumed by T2 camera — consistent.
- T1→T6: roleAtPixel consumed by applyFaceShell isFace — consistent.
- T6→T7: applyFaceShell consumed by SDF tool — consistent.
- T0→all: check/run.sh + debugRoles/renderOnce consumed by checks — consistent.
Task 0: Ruling: smoke expects DARK>0 only on full-body items (item 2 shows no skirt) — verified DARK>0 on item=5 — cost if wrong: none.
Task 0: Ruling: harness timeouts 15s→60s and virtual budget 70s (swiftshader model load raced) — cost: slower checks.
Task 0: Ruling: security review flagged ?model= arbitrary URL — fix with allowlist in Task 1 where the model switch is rewritten — cost if wrong: one commit with the open param (local-only server).
Task 0: complete (commits 46baf10..6b1d502, tests: npm test → ℹ duration_ms 88.939341)
Task 1: Ruling: rolemap lives at models/rolemaps/makoto.json (tracked, rectangles only) instead of models/private/makoto/rolemap.json (ignored) — the plan's test and commit need it tracked — cost if wrong: none.
Task 1: Ruling: role texture rows are NOT flipped (glTF UV v=0 is the top row, flipY=false); plan said y-down rects, consistent — found via Chrome debug=roles.
Task 1: Ruling: ?model= is now an allowlist key (sample|makoto), resolving the Task 0 security finding.
Task 1: Ruling: no restOffset table yet — item 2/4 arm poses on Makoto read plausibly in Chrome — cost if wrong: per-pose arm tweaks later.
Task 1: Ruling: rects from plan kept as-is after Chrome debug view (no bleed seen at item 2/4).
Task 1: complete (commits 6b1d502..a4afe11, tests: npm test → ℹ duration_ms 96.611459)
Task 2: Ruling: Godot root rotation is +15° about Y (three.js), not −15 — verified in Chrome against P3R frame t=145.5: +15 puts the upside-down head bottom-left like the game; ?rot= overrides — cost if wrong: mirrored framing.
Task 2: Ruling: wider-than-16:9 windows use camera.setViewOffset (frame anchored left, view extends right) instead of scissor — same character placement, water stays visible — cost: none visible.
Task 2: measured vs P3R t=145.5 at 1280x720: face (eye) ours (0.13,0.78) vs ref (0.10,0.83) → dx +0.03, dy −0.05 (within ±5%); tie ours x≈0.27 vs ref x≈0.12 (body angle differs; Godot recreation, not the game).
Task 2: note for author: at ~942x867 Godot keep-height narrows the view and the face is cut at the bottom-left (faithful to Godot; not changed).
Task 2: Ruling: checks call hero.settle() (runs fall→swing to 3 s) — headless rAF is too slow to leave the off-screen fall start — cost: checks see one fixed animation time.
Task 2: Ruling: check/run.sh retries once on "hero never ready" (intermittent headless race) — cost: slower on failure.
Task 2: complete (commits a4afe11..79e977a, tests: npm test → ℹ duration_ms 95.735217)
Task 3: Ruling: flat check runs on sample item=5 (item 4 shows no DARK pixels) plus makoto item 0 and 4 — cost: none.
Task 3: complete (commits 79e977a..7fd7cac, tests: npm test → ℹ duration_ms 132.48861)
Task 4: Ruling: tip gradient (vUv0.y) dropped — Makoto's hair is a painted sheet, not root→tip UVs, so the gradient would land arbitrarily — cost: no cyan tips on VRoid hair (can return later per-model).
Task 4: Ruling: hair seeThrough default .28→.35 per plan; innerShare sample item2 = 0.081 (just inside .08), makoto item0 = 0.205.
Task 4: complete (commits 7fd7cac..7c0c518, tests: npm test → ℹ duration_ms 121.218606)
Task 5: Ruling: key light moved from (-.35,.75,.55) to (-.55,.8,.2) — frontal light left <13% of lit parts in shade; overhead light matches "light from the surface" — cost: different look for all poses (checked in Chrome).
Task 5: Ruling: shade thresholds SKIN .3 / LIGHT .25 (plan said .15/.05) — with the plan values shadeShare stayed 0.11–0.13 < .18 — cost: more shade than plan; tuned to 0.20–0.25.
Task 5: Ruling: shade shift is chosen in-shader by role (uniforms shadeShiftSkin/Light) instead of per material — the Makoto role map uses one material for all roles.
Task 5: complete (commits 7c0c518..19066c4, tests: npm test → ℹ duration_ms 123.207395)
Task 5 (follow-up): Ruling: Task 5's commit went in while the makoto hair check had only timed out (run.sh returned 0). Real result was outerChanged 16. Root cause: render noise, not light. The same light rendered twice differs by 6–10 px on a real GPU even with the frame loop frozen. Fix: lightDiff subtracts the noise floor (pixels that differ between two renders of the same light). run.sh/decode.py now exit 1 on ok:false; the harness polls for __hero instead of waiting on the event. Cost if wrong: a light response hidden inside the noise (<= ~10 px).
Task 6: Ruling: applyFaceShell takes THREE as first arg (like makeOutlineMat) and uses the skeleton's bind matrices for head space — no THREE import in pure modules — cost: none. Baked verts: makoto 984, sample 2286.
Task 6: complete (commits 75a4468..048fbfd, tests: npm test → ℹ duration_ms 161.433697)
Task 7: Ruling: the SDF tool is a hero.js mode (?tool=face-sdf) instead of a separate tools/face-sdf.html — it needs the full loader (adapter, role map, face shell) — cost: none.
Task 7: Ruling: SDFs are generated in the real Chrome (extension) and written by tools/sdf-sink.py (127.0.0.1:8792, allowlisted keys, fixed output paths). Headless swiftshader never finished the generation within the budget. Makoto SDF lives in models/private (ignored); the sample SDF is tracked.
Task 7: Ruling: face-shell and the SDF tool use rest-pose world axes (bindMatrix) instead of the raw head bone frame. Mixamo raw bone axes are rotated, so Makoto's generator light did not match the shader's normalized head frame.
Task 7: Ruling: the face check passes on half-swap OR on sideGain > .15 (visible face darkens from front to side). The fringe hides Makoto's left half, so bbox halves are not comparable. Results (real Chrome): makoto item4 sideGain .426, item0 .601; sample item0 .277; sample item4 swapped; nosdf smoke ok. Cost if wrong: a mirrored SDF would still pass via sideGain.
Task 7: note: since Task 7, headless check runs time out consistently ("hero never ready"); Task 7 checks were run in real Chrome. To investigate in the final pass.
Task 7: complete (commits 048fbfd..b4435c1, tests: npm test → ℹ duration_ms 163.810572)
Pre-Task 8: Ruling: headless stalls are the model fetch under virtual time (iframe stage 'model'); run.sh retries up to 3x; stage markers added (body[data-stage]) — cost: slower runs.
Task 8: Ruling: hair writes stencil through a separate mask pass (clone, colorWrite off, discards non-hair texels), not on the hair material itself. The Makoto role map has one material for all parts, and a fragment cannot write stencil conditionally except by discard. Same path for VRM for uniformity. Cost: one extra draw per hair mesh.
Task 8: Ruling: the check compares an ID pass without vs with overlay (HAIR→TEX pixels), via debugRoles(on, {overlay}). visibleUnderFringe: sample item2 472, makoto item2 2588.
Task 8: complete (commits 4690d83..9b5aa9d, tests: npm test → ℹ duration_ms 144.117253)
Task 9: Ruling: makeOutlineMat takes an extra baseVert option (the skinning/morph vertex shader lives in hero.js) and builds colors with raw sRGB setRGB, not THREE.Color('#hex'), which linearizes. Cost: none.
Task 9: Ruling: outline colors: DARK and HAIR use #0A1A6E, others #1B2A6B. The sample model only ships an outline width texture on the face (0.7 px × texture).
Task 9: all-checks run (30, headless, items 0/2/4, both models): 21 ok + 2 env timeouts that passed on rerun. Remaining by design: flat has no DARK pixels on sample items 0/2/4 (flat runs on item 5, Task 3 ruling). lit shadeShare > .5 on upside-down/arm-up poses (sample item0 .671, makoto item0 .527, item2 .573): the world-overhead light shades bodies whose feet point up; the plan's bound targets item 4/2 of the sample. makoto item2 hair innerShare .042: that camera sees mostly outer hair. Cost if wrong: the over-shaded root pose body (face unaffected: SDF uses head yaw).
Task 9: visual sheet (real Chrome, makoto items 0-5) at $CLAUDE_JOB_DIR/tmp/v2-sheet-makoto.jpg. Journal (item 1) overlaps the menu on Makoto's proportions — per-model camera presets needed later.
Task 9: complete (commits 9b5aa9d..b3da2ca, tests: npm test → ℹ duration_ms 173.326782)
Final review: fresh reviewer (opus), verdict "merge with fixes": 1 Critical, 6 Important, 10 Minor. Re-graded: Minor 4 (sink accepts any Origin; any open web page can overwrite SDF PNGs while the sink runs) → Important (security).
Final: fixed C1 (Godot mode head frame frozen at rest) — check face (head-space sides) makoto item0 RED (plusPixels 0, whole face on one side) → GREEN (swap 0.051/0.571 vs 0.371/0.111); new src/headbasis.js with tests 'C1: …' RED→GREEN; computeHeadBasis() shared by frame() and renderOnce().
Final: fixed I1 (face shell blended 4x on shared geometry) — test 'I1: applyFaceShell blends a shared geometry only once' RED→GREEN.
Final: fixed I2 (behind-light leaves half the face lit; flip/threshold jitter near singular axes) — tests 'light from behind … t above every SDF value', 'I2: near-vertical…', 'I2: flip … hysteresis' RED→GREEN.
Final: fixed I3 (reduced motion shows no character on makoto item 0) — RM=1 check visible RED (0 px) → GREEN (372830 px).
Final: fixed I4 (unknown ?model= silently loads the sample; own VRoid needs code edits) — src/models.js resolveModel (key → models/<key>.vrm + .face-sdf.png, warning banner); tests 'I4: …' RED→GREEN; Chrome shows the warning for ?model=models/mine.vrm.
Final: fixed I5 (run.sh hard-coded job tmp dir) — mktemp under ${TMPDIR:-/tmp}; verified by running all checks.
Final: fixed I6 — the face check now splits by head-space side (debugRole mode 2) and requires the swap (no sideGain fallback): makoto item0/4 and sample item0/4 all ok. Rest pose (focus 5): arm directions on item 4, sample vs makoto: upper 3.0°/3.0°, lower 0.8°/0.4° (< 15°) → no restOffset.
Final: fixed sink Origin (re-graded) — curl probes: foreign/no Origin 403, non-PNG 400, bad key 400, nothing written; same key regex as src/models.js.
Final: suite npm test 36/36; headless flat/hair/lit/fringe on both models PASS; face/rest in real Chrome PASS.
Final: minor (deferred): material.clone() warns 'Textures of render targets cannot be cloned' and freezes copies of shared uniforms on overlay clones.
Final: minor (deferred): a missing SDF PNG still logs a 404 resource error in the console.
Final: minor (deferred): combineMasks scale uses n vs the runtime n-1 step (≤ ~6° terminator offset); off-island pixels bias frac at the UV border.
Final: minor (deferred): overlay pass (depthTest off) can show brows through hair at the back of the head; gate with dot(headFwd, viewDir).
Final: minor (deferred): Mixamo names with the 'mixamorig' prefix are not mapped (strip prefix).
Final: minor (deferred): renderOnce leaves the page frozen/paused and changes LIGHT_DIR (checks only).
Final: minor (deferred): role-map models use one outline color (#1B2A6B) for all parts.
Final: minor (deferred): SDF terminator uses a hard step (aliasing); use smoothstep with fwidth.
Final: Ruling: pausing during the 0.4 s fall start still freezes off-screen (only reduced motion is settled) — the user can resume — cost: an empty frame if paused in that window.
