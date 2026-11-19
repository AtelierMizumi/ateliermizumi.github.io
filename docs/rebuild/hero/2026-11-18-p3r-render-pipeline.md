# P3R menu: the real render pipeline, layer by layer

Status: research 2026-11-18. Feeds the v4 plan. It supersedes v3 Task 1's water: the author rejected the full-frame caustic net because it removes the underwater depth.

## Sources
- **Acerola, "How Persona Combines 2D and 3D Graphics"** ([dVWkPADNdJ4](https://www.youtube.com/watch?v=dVWkPADNdJ4)), menu part 19:25–21:43. Analysed from the transcript plus 1 fps frames and full-res stills at 1080p. Frames stay in the private job tmp folder.
- **Ultipuk**: the Godot recreation ([repo](https://github.com/Ultipuk/persona_3_reload_pause_menu), [blog](https://ultipuk.xyz/blog/recreation-of-persona-3-reload-ui/)). Exact node tree and parameters were read from `background_pause_ui.tscn` and the shaders.
- **Adrian Kowalik**, UE5 recreation ([page](https://adrian-kowalik.com/projects/persona-3-reload-ui-recreation)). Its character mask uses two scene captures plus a color-ID mask. It has no poses, camera work or bubbles.
- **deltea/p3r-pause-menu** composites the official video, so it is not a rendering reference.
- **Game material instances**: the local rip `AllModelXPS/PC0001/Models/MI_*.json`. Only parameter values are noted here. The rip itself stays local, never committed or published.

## 1. Frame order (Acerola 19:49–21:13)
1. The menu has its own scene: a Z pre-pass of the model, then edges and "lighting". There are no lights, so shadow maps and the related passes are skipped.
2. The model's blue parts are a **screen-space mask** that shows the water background through the model.
3. The UI is assembled after the scene. The two caustics are rendered **into separate buffers and blurred a bit**.
4. Everything after that is transparent and drawn **back to front**:

| # | Layer | How (Ultipuk values, matched against Acerola's frames) |
|---|---|---|
| 1 | Background = the frame captured **at pause** | Captured once, never re-rendered. |
| 2 | Posterize + gradient map | Luma (BT.601) is mapped to a 5-step **constant** gradient. Offsets 0 / .31 / .48 / .77 / .81 map to `#060A2B` `#0C124C` `#1B38F0` `#3351FF` `#FCFEFE`. |
| 3 | Wave warp ("seen through water") | `uv' = a + uv·(1−2a) + (0, sin(uv.x/0.08 + t·0.5))·a`, with a = .02. |
| 4 | Tint, heavy light blue | `#007FD2` at α .82, normal blend. It goes **under** the caustics, so it tints only the background. |
| 5 | Caustic 1: the surface band with drips and bubbles | Additive blend. Color `#54EDEA` at α .25. Updates **6 times per second** (stepped, not smooth). It uses two scrolling cellular-noise samples (scale .5 and (1, 4), velocities −.07 and +.1), `pattern = step(.79, mask − abs(p1−p2))`, plus a bubble term from a second noise with a vertical mask. The hand-drawn mask is white over the **top third** with a hill-shaped lower edge and black in the middle, with a faint ramp at the bottom for bubbles. The layer covers the full width, to 162 px above the bottom at 1080p. |
| 6 | Caustic 2: the glint | Additive blend. Color `#96E3EF` at α .47, cut .48, 6 updates/s, Perlin noise. It is a **512 px square near the top right** (x from W−688 to W−176, y from −16 to 496 at 1080p). Its mask is a soft blob made of horizontal streaks. |
| 7 | Gaussian blur | σ 1.4. Ultipuk blurs at **one third resolution**, which cut frame time from 28 ms to 12.5 ms. |
| 8 | Dark gradient (depth) | Bottom `#000F6D` α 1 → 7.5 % `#00077C` α .78 → top `#1043F5` α 0. |
| 9 | Light gradient | **Additive**. Transparent up to 47 % height, then `#00FCF2` at α .39 at the top. |
| 10 | **Cool white shape** | The slanted panel on the left. It is the **only** layer that receives the character's shadow; the water does not (author's observation). |
| 11 | Text indicator | "01 MAIN": the giant vertical word plus the index number. |
| 12 | The 3D model | Flat and transparent, with AA. |
| 13 | Confetti | Polygons with a gradient fill and additive blend, near the character. |
| 14 | Buttons / menu items | Drawn last. |

Measured on the finished frame at x = 70 % (Acerola still t=143):

| Height | Color |
|---|---|
| top | `#5CFDFF` |
| 25 % | `#2290E9` |
| 50 % | `#0D4EB8` |
| 80 % | `#0629AE` |
| bottom | `#0013AA` → `#000854` |

The bright cyan exists **only near the surface**. Everything below the band is calm, deep blue, with the posterized room faintly readable.

## 2. The character in the menu
- **Game materials** (all ~70 Makoto MIs): `UseUIColor = true`, `ColorA_UI #3F95DA`, `ColorB_UI #FFFFFF`, `ColorMask_UI .5` (eyes 1.0). The menu model is a **two-color UI mapping, blue → white**, not lit color. The model's textures are gray (Acerola shows the atlas).
- **Toon parameters**, for reference outside the menu:
  - threshold 0 (skin −.1), softness .1 (skin .05, hair .2), darkness .3 (hair .25);
  - `SphereNormal_Toon .3`, i.e. a 30 % sphere-normal blend, the same idea as our face shell;
  - rim width .7, threshold .3, intensity .7.
- **Ultipuk's shader**:
  - `mix(background(windowUV), albedo, albedo.a · (1 − albedo.b · fresnel³))`;
  - the texture **alpha** marks see-through parts (painted by hand);
  - **Fresnel** also lets the water through on edges (collar, nose, mouth);
  - the window UV fixes the mask when the viewport is not 1920×1080;
  - premultiplied alpha removes dark AA fringes.
- **Ours already matches:** screen-space water in DARK / outer hair, an unlit white, a cyan rim, the face SDF, and the nose/blush (v3).
- **Ours differs:**
  - our ghost (light silhouette) is drawn over the water too; it must land **only on the white shape**;
  - our water is a procedural caustic net over the whole frame; it must become the stack in §1.

## 3. Transitions and bubbles
- **Opening:** 10 hand-drawn frames (SVG, splash + bubbles), each with a mask that reveals the gameplay frame. Each frame shows for **50 ms** (3/60 s); Ultipuk rounds this to the monitor refresh. Meanwhile Makoto falls in, the text spawns and the cursor springs.
- **Back to the main menu:** a double-circle mask (the second circle is ≤ the first, scale .8), tweened 0→1. The author also sees **bubbles on return** (after the clock spin, or when returning to main). That is the same splash/bubble family; we play a short bubble burst on return.
- **Submenu entry:** a wavy-circle blot, `r + amp·sin(period·(θ − progress·0.4π))`. It rotates with progress. A second, **scaled and blue-tinted** copy of the frame follows (faster, slightly delayed). The tint is `rgb·(.25, .5, 1)`.

## 4. Per-menu scenes (author, images 27–33)
Each scene uses the same pipeline. Only the idle animation, expression, pose and camera change.

| Menu | Scene | Props |
|---|---|---|
| Skill | Upside down, holding the evoker | evoker gun |
| Item | Face up, fingers spread, sinking, fully under water | — |
| Equip | Small in frame (the menu has wide elements) | MP3 player and necktie floating, sinking |
| Quest | Sits backwards on a chair (school); the chair is hidden | a second chair falls on the left |
| Social Link | Centered, full background; the white rectangle cuts across the body; confetti below the waist | tarot cards fall in the dark left; he holds a card |
| Stats | Lying down, holding a mirror shard | the shard renders something, e.g. another face (the Persona-mask idea); it can double as the selector |

## 5. Posing and camera tooling
- Ultipuk posed Makoto and the camera **in Blender**, then exported the animation.
- Our hand-typed bone angles are the weak point (the author: "very bad").
- Options:
  - **(A) Blender + [blender-mcp](https://github.com/ahujasid/blender-mcp)** (recommended). Claude drives Blender through MCP:
    - scene info and arbitrary bpy code: pose bones, IK, camera, fov;
    - viewport screenshots to judge the pose;
    - exports per-menu glTF actions plus a camera node, which three.js plays through `AnimationMixer`.
    - Cost:
      - installing Blender (`pkg blender`, needs sudo);
      - a third-party add-on and MCP server, to be read before running;
      - a Makoto import path (the FBX/PMX in the new folder, or our glTF).
  - **(B) An in-page pose tool** (`?tool=pose`): TransformControls on IK targets (three `CCDIKSolver`), saving pose JSON. No install, but it is a tool we would have to build and maintain.
  - **(C) Ready pose sets** (`.vrma` / Mixamo): fast for idles, but they cannot express props or these specific scenes.

## 6. What the "frame at pause" is on a website
- P3R freezes the gameplay frame. A blog has no gameplay, so the background source must be chosen.
- Candidates:
  - the page the visitor came from (a DOM snapshot is costly and fragile);
  - a fixed illustrated or photographed scene per section (cheap, art-directed);
  - a live render of a simple room scene once at load.
- Either way, the source goes through the same posterize → gradient map → warp → tint chain, so its detail only needs to be readable, not pretty.
