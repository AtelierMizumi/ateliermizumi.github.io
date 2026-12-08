# How the Persona 3 Reload pause menu is built (teardown)

Status: research 2026-11-18. Evidence labels: **[official]** Atlus/Famitsu, **[code]** read in a recreation's source, **[inferred]** my reading, not confirmed for the original.
Sources read: Famitsu interview via [Persona Central](https://personacentral.com/p3r-interview-menu-ui/); [Ultipuk/persona_3_reload_pause_menu](https://github.com/Ultipuk/persona_3_reload_pause_menu) (Godot, source read in full); [deltea/p3r-pause-menu](https://github.com/deltea/p3r-pause-menu) (Svelte, source read in full); [Adrian Kowalik UE5 recreation](https://adrian-kowalik.com/projects/persona-3-reload-ui-recreation) (write-up). Not yet watched: [Acerola's video](https://www.youtube.com/watch?v=dVWkPADNdJ4), cited by two recreations as the main technical reference.
Clones for reference (not vendored, contain ripped game assets): `~/.claude/jobs/b55ae4aa/tmp/research/`.

## 1. What Atlus says [official]
- The menu character is "a 3D model made exclusively for the UI", with many bones and polygons.
- Look: sea-like blue, "shimmer and gradation as if underwater", "sparkle and reflection like glass".

## 2. The character: unlit, flat texture, holes that show the water [code, Godot]
> Corrected by §8 (frame analysis of the real game): the original is **not** fully unlit. Skin and shirt have a hard
> 2-tone cel shade; only the dark cloth reads as background. The Godot recreation simplifies this.

- **Unshaded shader.** No lighting at all: `render_mode ... unshaded`.
- **A repainted UI texture** (`makoto_ui_texture.png`): almost all white, a few flat cyan shapes (hair tips), black eye shapes, and large **transparent areas**.
- **Where the texture is transparent, the shader draws the background** behind the model (sampled by screen UV): `ALBEDO = mix(background, albedo, mix_value)`.
- **Fresnel edge blend:** `mix_value = alpha * (1 - blue * fresnel(...))`, so silhouette edges (nose, cheeks, collar) fade into the background.
- Consequence [inferred]: the deep-blue hair and shadows in the reference shots are largely **the water itself seen through the character**, which is why the figure looks "ambient" and the caustics move across it. This matches what the author saw as "white, blue and black colors without any shading".
- Falling animation on open, bobbing loop afterwards; mesh, skeleton, animation and camera set up in Blender.

## 3. The water background is the game world, recolored [code, Godot + UE5 write-up]
- The gameplay view is rendered to a separate viewport (no HUD), **downscaled 3x, Gaussian-blurred**, then **color-mapped**: luminance (0.299R + 0.587G + 0.114B) looks up a 5-color gradient.
- Layers on top: sinusoidal distortion, a tint, two caustic layers (the original seems to use pre-baked caustic/bubble textures).
- Downscale + blur cut frame time by about 40% in the Godot version.
- UE5 version: scene capture → desaturate → posterize → cyan/teal gradients; stencil masks let hair take the water distortion while the face stays clean.

## 4. Menu text and the selection [code, Godot + Svelte]
- Text lives in its own viewport so it can have **ripple** (sine distortion) and **shimmer** (scrolling noise).
- Each option has its own rotation, offset and z-order (Svelte values: rotation −25° to +8°, offsets up to 80 px), overlapping by about 32 px.
- Unselected options cycle through three cyans (`#16CFFB`, `#7DE6FD`, `#77FEFC`).
- **Selection:** the item scales up with a spring (about 100 ms, bounce), turns **black**, and a two-polygon cursor (white triangle + pink back triangle) sits behind it.
- **The red is a mask, not a stripe:** the cursor's shader reads the text layer under it; where the text is black (selected) the cursor shows **red**, where it is blue it shows white. In Svelte this is a red copy of the word masked by the triangle shapes. So only the part of the word inside the triangle turns red.
- The pink back triangle pulses (scale 1.05 for 100 ms every ~750 ms).

## 5. Transitions [code, Godot]
- Scenes sit in containers with mask shaders: two expanding circles to exit, a "blot cut" to enter submenus; a `progress` uniform is tweened.

## 6. What this changes for us

| Before (our attempt) | After (what P3R-style menus do) |
|---|---|
| Post-process a painted model's luminance into 5 tones | **Author a flat texture** (white / one cyan / black) and leave shadow regions **transparent** |
| Fake "surface light" gradient | **No lighting**: unlit material; the water provides the color |
| Separate shader for caustics on the figure | Caustics come for free: the water shows through the holes |
| Rim tint | Fresnel blend of edges into the background |
| Red slash / stripe through text | A red **masked copy** of the selected word inside the cursor triangle |

Pipeline consequence for the hero (see `2026-11-18-hero-character-pipeline.md`):
1. VRoid character with **flat textures painted in 3 values** (white, one cyan, black) and alpha holes where the water should show.
2. three.js: render the water to a texture; the character uses an **unlit ShaderMaterial** that samples that texture by screen UV wherever its own alpha is low, plus a Fresnel edge blend.
3. Keep the hard cast shadow and the close tilted crop from our tuning (`atelier-ds/ambient` defaults: scale 1.3, anchor 0.44/0, tilt +7°).
4. The `ambient` post-process stays useful for painted art and covers; it is not the hero path.

## 8. Frame analysis of the real menu [observed]

Method: `uvx yt-dlp` downloaded the gameplay capture [4d6x1CIgLSc](https://youtu.be/4d6x1CIgLSc) (167 s, 720p60); `ffmpeg -vf fps=1` gave 167 frames, tiled into contact sheets and cropped at key times. The transcript is song lyrics only, with no information. The capture and frames stay in the private job tmp folder and are never committed.
The article [marinaysushistorias](http://marinaysushistorias.com/persona-3-reload-te-dejara-hecho-polvo) is a story review with nothing about the UI.

### 8.1 Materials on the menu character (main menu, Skill, Equip, Stats list, Social Link, System)

| Part | What the frames show | Render class |
|---|---|---|
| Face, hands | Pure white base. One **hard** shadow step in pale cyan/lavender (never gray), in **designed shapes**: a hair-cast band under the fringe, one cheek patch, the eye socket. No gradients. Thin blue-gray line art; pale cyan lips. | **cel 2-tone** with an authored (SDF-like) face shadow |
| Shirt, collar, cuffs | White, with a pale blue cel shadow and **cyan edge lines** at silhouette and folds | cel 2-tone + rim line |
| Jacket, trousers | One flat deep blue (~`#1A2FB0`), about the value of the deepest water and the SYSTEM disc, so it **merges with the background**. In Stats and Social Link the classroom shows **through** it. Cyan rim lines on the edges. | flat tint + **background see-through** (alpha < 1) |
| Hair | 3 flat blues (navy / blue / cyan) + a few **black** strands and cyan tips. Near the top of the frame everything burns toward white (light from the surface). | 3-step ramp, partly see-through |
| Headphones | White with a blue outline: they read as part of the skin/shirt family, not the background | cel 2-tone |
| Tie | The only solid **black** area besides pupils and line art | flat accent |
| Eyes | Cyan iris, black pupil and lash shape | flat |
| Pink/red | Small pink, red and blue **shard particles** drifting in front of the body. They are not a material. | particles |

So the user's reading is right in substance: the figure is a hybrid, with the light side (skin, shirt, headphones) cel-shaded with a hard designed shadow, and the dark side (jacket, trousers, part of the hair) dissolving into the water. One correction: the headphones belong to the light family, not the background family.

### 8.2 The "shadow" is a light ghost, not a dark one
Social Link (t=85–108), Stats (t=34–40) and Equip (t=147–165) show a **flat copy of the silhouette offset behind the figure**, in light gray on white and lavender on blue (white at about 40–60 % opacity). Our tuned dark navy cast shadow is the wrong value; it should be a **light ghost**.

### 8.3 Second render mode: the party portraits (Stats detail, t=41–69)
These are not water but **grayscale manga cel**: white skin, gray shadow, black hair masses with hard edges, plus **one signature color per character** on clothing or the panel behind them (Makoto blue, Yukari magenta, Akihiko red, Fuuka green, Aigis yellow). The hard, toon-shaded outer-face light that the user compared to Genshin/HSR/WuWa is clearest here.

### 8.4 One pose and one camera per menu item
| Menu | t (s) | Pose / camera | Makoto's size |
|---|---|---|---|
| Root menu | 2–3, 145 | upside down, falling, head bottom-left, extreme close-up, hair streaming up | face ≈ 40 % of height |
| Skill | 4–7 | lying sideways upside down, head bottom-right, arm reaching up-left | upper body |
| Item | 10–13 | face only, faded deep behind the list | ghost |
| Equip | 15–21, 147–165 | lying on his back, head low-right, arm raised, slow drift | upper body |
| Persona | 23–32 | no Makoto (Persona model) | – |
| Stats list | 34–40 | hand on forehead, three-quarter face, close-up, tilted | head + hand |
| Quest | 73–82 | full body, small, falling at the right edge | about 30 % of height |
| Social Link | 85–108 | standing, holding a tarot card, face cropped off the top | torso |
| Calendar | 111–116 | no Makoto (big disc + date) | – |
| System | 118–124, 140–144 | full body, small, sprawled and falling inside the disc | about 40 % |
| Config | 131–133 | curled up, glowing cyan hand | upper body |

Each submenu also gets a **giant section word** as a background layer (light gray on white/blue: EQUIP, SOCIAL LINK, CONFIG, PERSONA, REWIND), and SYSTEM gets a giant black word on white + a deep-blue disc + a large gray numeral (the in-game day, "9").

### 8.5 Transitions
t=14: the screen is cut by a single dark-blue organic blob (blot-cut mask). t=70: a white outline polygon on dark gray (mask growing from a shape). The root menu re-enters with a white diagonal sweep.

### 8.6 Toon technique reference (WuWa model breakdown, [ikn2o6ThIxk](https://youtu.be/ikn2o6ThIxk), transcript + frames 360–560 s)
- **Custom normals** on the face, transferred from a smooth "face shell", so the light gives smooth, clean shadows.
- **SDF face shadow map:** painted shadow shapes for each light angle, baked into one SDF; the light direction picks a threshold. Shadows are designed, not computed.
- **Outline:** inverted hull (solidify, flipped normals, backface culling, flat unlit color), with **thickness painted per vertex**: thin on the face and fringe, thick on the hair and clothing silhouette.
- **Material:** the face texture is almost one flat color. Toon = base × shadow tint through a sharp ramp. Node inputs: Diffuse, Shadow Tint, Matcap, Specular Tint, Rim Amount, then an SDF mix.
- **Shape keys for camera cheats:** the nose and mouth shift toward the camera, which only has to look right from the shot angle. Each P3R menu has a fixed camera, so this fits.

## 7. Not to copy
Both recreations ship ripped assets (Atlus fonts Rodin/Skip, music, a captured background video, a fan model). We take techniques only; fonts stay Barlow Condensed / Be Vietnam Pro, art is original.
