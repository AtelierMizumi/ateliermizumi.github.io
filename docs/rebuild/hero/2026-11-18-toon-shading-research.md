# Toon shading research: WuWa "Hsin" breakdown → our P3R-style three-vrm render

Status: research 2026-11-18. Feeds the plan `2026-11-18-hero-render-v2-plan.md`.
Primary source: Vertex Arcade, "A Pro Anime Game Studio Sent Me Their 3D Models" ([ikn2o6ThIxk](https://www.youtube.com/watch?v=ikn2o6ThIxk), 941 s). Kuro Games supplied the model; the author reverse-engineered the parts they withheld.
Method:
- `uvx youtube-transcript-api` for a timestamped transcript.
- `uvx yt-dlp` for the 720p video.
- `ffmpeg` contact sheets per section: SDF at 1 fps, other sections at 0.5 fps.

Frames stay in the private job tmp folder.
Second source: the author's notes on P3R (image 18, frames in teardown §8) and their corrections to prototype v1.

## A. What the author (Thuận) corrected in prototype v1

| # | Observation in P3R | v1 did | v2 must |
|---|---|---|---|
| A1 | Parts that blend with the background (jacket, trousers, outer hair) have **no shading at all** | dark cloth had 2 cel tones, hair a 3-step ramp | flat color + water see-through + edge line only |
| A2 | Hair splits into **outer layer dark** and **inner layer light** (the side facing the head/nape is bright cyan, a common recent anime-art convention) | hair lit by N·L | outer = deep flat, inner = light cyan, chosen by face side / depth, not by light |
| A3 | Lit parts (skin, shirt) carry **more** shading than v1 | almost all lit after the "creepy" fix | richer cel on skin and shirt, with hue-shifted shade colors |
| A4 | The face uses a designed shadow (WuWa-style SDF), with light handling | fringe band + flat white | SDF face shadow driven by the head-space light angle, plus the fringe band |

## B. Techniques in the video (timestamps) and how they port

### B1. Custom face normals ("face shell"), 1:23–2:58
- **What it shows:** the face mesh is shaded as if it were smooth. The nose and lips do not create shadow noise.
- **How the author rebuilt it:** separate the face, wrap a smooth "Spider-Man mask" shell around it, then copy the shell's normals onto the face (Data Transfer modifier, face-corner custom normals). Compared side by side, the result "looks almost identical" to the official model.
- **Port:** do it at load time in JS, so no Blender step is needed.
  - Fit an ellipsoid to the face vertices in head space.
  - Set each face vertex normal to `normalize(mix(meshNormal, ellipsoidNormal, w))`, where `w` falls off from the face center toward the jaw and ears.
  - VRoid faces are a separate primitive (`Face_00_SKIN`), so selection is trivial.
- v1 does a crude version in the fragment shader with a sphere. v2 moves it into the geometry, so the outline and the SDF lookups use the same normals.

### B2. SDF face shadow map, 2:59–4:17
- **The texture:** an SDF in **face UV space**. It is a horizontal gradient (dark to white across the face) with authored shapes: a lit nose triangle and nostril dots.
- **How it is built:**
  1. Paint about 15 binary shadow masks, one per light angle (crescent → half face → full).
  2. Convert them into one SDF with a generator tool. On screen: "Face SDF Generator" and "Cel Face Shadow Map Generator".
- **Shader:**
  - `threshold = f(angle of light around the head's up axis)`.
  - `shadow = sdf(u, v) < threshold`.
  - Sample at `1 - u` when the light comes from the other side (the author notes he simplified this by not flipping).
  - Blender drivers feed the sun rotation into the threshold, so rotating the sun only changes which part of the SDF is used.
- **Result:** deliberate anime shadows on the nose and cheeks. The comparison at 4:00–4:17 shows default, smooth and SDF side by side.
- **Port:**
  - (a) **Generate the masks automatically.** Render the face with B1 normals at N light angles into UV space, using a WebGL pass that rasterizes UV → mask. Combine them with a distance transform (8SSEDT or JFA) into a single-channel SDF PNG, then hand-touch the PNG if needed.
  - (b) **Shader:** use head-space light yaw for the threshold and pitch for a small bias, with the U flip.
  - The tool is a one-off page in the prototype (`tools/face-sdf.html`). It writes `face-sdf.png` per model.
- **Trade-off:** the masks are only as good as the shell normals. Authoring by hand is better, but that is art work. Start with the generated SDF.

### B3. Outlines, 4:17–6:18
- **Method:** inverted hull (solidify, flip normals, backface culling), filled with a flat unlit color.
- **Thickness is painted per vertex:** thin on the face and fringe, strong on the hair and clothing silhouette.
- **Port:** v1 already has a hull with a constant pixel width per role. For v2:
  - Add a per-vertex width from MToon's `outlineWidthMultiplyTexture`. VRoid exports one, which three-vrm exposes on the MToon material before we replace it. Sample it in the vertex shader by UV.
  - Fall back to the per-role width when the texture is missing.
  - Outline color per role: ink-navy on light parts, deep blue on see-through parts. P3R's lines are blue-gray, never black on the body.

### B4. Material: flat texture + basic toon, 6:18–7:28
- **Textures:** the face is almost one flat color. Metals and cloth have their shine painted in.
- **Basic toon node graph (7:06–7:20):**
  - Diffuse → Shader-to-RGB → Color Ramp, where two stops close together make a sharp edge.
  - Then **multiply base × shadow tint**. The shadow tint is a **saturated, hue-shifted color** (peach on skin), not gray.
- **"Fancy" group inputs:** Diffuse, Shadow Tint, Metallic, Base Roughness, Normal, Detail Multiply, Matcap Overlay + Amount, Extra Specular, Specular Tint, Alpha, Rim Amount, then an SDF mix (frames 418–424).
- **Port:**
  - Lit roles use `base × mix(shadowTint, 1, ramp(N·L))`, with ramp stops from uniforms (`shadeShift`, `shadeSoft`).
  - Shade tints: skin → pale cyan-lavender; shirt → light blue. That is our palette's hue shift; it is never gray.
  - Optional third step (core shadow) for the shirt folds.
  - Rim and matcap are low priority.

### B5. Hidden geometry and clipping, 8:50–10:55
Bodies under clothing and the skull under the hair are deleted to avoid clipping. VRoid already does this on export; nothing to port.

### B6. Eyes and brows through the fringe, 10:57–11:52
- **What it shows:** in game, the eyebrows and eyes stay visible through the fringe, slightly transparent.
- **How it is done:**
  1. Render passes: the normal image, a fringe-only pass, and an eyes-and-brows pass.
  2. Fringe ∩ eyes gives the "hidden" mask.
  3. Use that mask to make a lighter, hair-colored copy of the eyes and brows, multiply the original outlines back on, and composite it over the image.
- **Port in WebGL with the stencil buffer, no extra passes:**
  - (1) Draw the hair with `stencilWrite`, ref 1.
  - (2) Draw the brows, lash line and iris a second time with `depthTest: false`, `stencilFunc: Equal 1`, hair-tinted at about 45 % opacity.
  - This is cheap and fits our render order (TEX materials already render last).

### B7. Shape keys, 11:53–13:52
- **Expressions:** brows angry/sad, blink, eye moves, mouth shapes, combined freely.
- **Emote icons:** hearts, blush lines, "?", "!", a sweat drop, a scribble. They are hidden planes inside the head that a shape key scales into place.
- **Camera cheats:** keys move the mouth and nose up, down, left and right. The face only has to look right from the shot angle.
- **Port:**
  - VRM expressions cover the first group: preset + custom.
  - A per-pose camera cheat needs custom morphs authored in VRoid or Blender. That is out of scope until the own character exists.
  - Emotes could be DOM/SVG decals anchored to the head bone, a cheap substitute for the hidden planes.

### B8. Rig, 13:52–15:30
About 1000 bones, half of them for the dress, driven by control rigs plus physics (Blender "wiggle bones"). Our equivalent is VRM spring bones; no change.

## C. Priority for v2

| Priority | Item | Why |
|---|---|---|
| P0 | A1 flat see-through parts; A2 outer/inner hair | the author's direct corrections; they define the P3R read |
| P0 | B4/A3 toon ramp with hue-shifted shade on lit parts | the base of every lit material |
| P1 | B1 face-shell normals in geometry; B2 SDF face shadow + tool | the face is where "creepy vs alive" is decided |
| P1 | B6 eyes and brows through the fringe | it makes the face readable under the fringe; cheap |
| P2 | B3 variable outline width from the MToon texture | refinement |
| P3 | B7 emote decals; camera-cheat morphs | needs the author's own model |
