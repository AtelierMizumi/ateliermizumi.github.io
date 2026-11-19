# P3R menu video, second pass: what v2 still gets wrong

Status: research 2026-11-18. Feeds `2026-11-18-hero-render-v3-plan.md`.
Source: [4d6x1CIgLSc](https://youtu.be/4d6x1CIgLSc), 720p60.
- Crops at native resolution (no scaling): face t=20.3, 36.5, 145.5; shirt t=86.5; jacket t=160.5.
- 10 fps strip of the jacket over 0.6 s (t=160).
- 15 fps strips of the menu opening (t=1.55–2.55) and of a submenu entry (t=13.55–14.55).

Frames stay in the private job tmp folder.
Trigger: the author's review of v2 (images 19–22): the jacket is not covered by water, the shirt has dark shading, the name is soft, and the face has no nose.

## 1. Water over the character (author: "the water mass must be laid over dynamically, following the character")
- **Social Link, t=86.5:** the classroom behind Makoto (desks, people, vertical light streaks) runs **straight through the jacket**, almost at full contrast, only darkened toward navy. The jacket is the background multiplied by a blue tint. It is not a flat color mixed with a little background.
- **Equip, t=160–160.6:** the jacket is deep blue, and the background's vertical streaks continue across it. Over 0.6 s the streaks stay fixed on screen while the jacket and arm move, so the sample is in **screen space**. When the character moves, it reveals different water: that is the "dynamic" part.
- The outer hair behaves the same way, at a lower strength. The white parts never show the water.
- **v2 gap:**
  - The DARK branch is `mix(cloth, water·tint, .5)`, so half the result is a flat color.
  - Our water (caustic net, shafts) is visible behind the jacket, but its contrast on the jacket is halved.
  - **Fix:** `col = water · tint` with strength ≈ .85–1, plus an optional darkening curve. Keep the cyan edge.

## 2. White shirt and hands are flat (author: "this must be flat, never darker because of the light")
- **t=86.5 and t=36.5:** the shirt, cuffs and hands are pure white. Shape comes only from **thin blue-gray drawn lines** (folds, finger separations) and a **cyan edge** where the silhouette meets the water. There is no shaded region anywhere on white cloth or hands.
- **v2 gap:** Task 5 added a hue-shifted ramp to LIGHT and SKIN (shadeShare .2–.25). That contradicts the frames.
- **Fix:**
  - LIGHT and body SKIN become unlit: paper + painted lines + rim.
  - Only the **face** keeps designed shading (SDF, fringe band, nose).
  - The Task 5 `lit` check gets replaced by a light-invariance check, like `flat`, on LIGHT and SKIN.

## 3. The face: nose and blush (author: "the nose should be softly shaded with a pink glow like the original")
- **t=145.5 (root, upside down):** a **small cyan drop** marks the nose tip, with a **pink dot** beside it. The cheek under the eye has a cyan patch. Everything else is white.
- **t=20.3 (Equip):** a **soft pink/magenta patch** sits on the cheek under the eye.
- **t=36.5 (Stats):** pink specks under the eye, a cyan iris, and thin gray lines for the lips and nose.
- So the face uses three marks: a soft nose shadow (cyan → pink), a pink blush, and the hard SDF / fringe shadow from v2.
- **v2 gap:** the face-shell normals flattened the nose away. That is intended for the main shadow, but nothing replaced the nose mark.
- **Fix:**
  - Keep the **original normals** as a second attribute (`normalOrig`) when the shell is baked.
  - Nose and cheek shading come from `max(0, dot(nShell, L) - dot(nOrig, L))`, i.e. where the real geometry turns away from the light more than the shell does. Use that as a soft mask (smoothstep, not step) and tint it from cyan to pink.
  - **Blush:** read from the face texture's redness (`r - g` of the base color). VRoid and Makoto both paint a warm cheek. Draw it as a soft pink (`#FF8FB8` at ~45 %), never as a gradient toward gray.

## 4. Typography is vector-sharp (author: "the name does not render crisp")
- The game's giant words ("MAKOTO" vertical, "SYSTEM", "EQUIP") are crisp at 720p.
- **v2 gap:** the backdrop canvas is drawn at **half** the drawing-buffer size and then magnified (`res / 2`), so the edges look soft.
- **Fix:** draw the backdrop at the full drawing-buffer size (DPR-aware) and redraw on resize, with nearest-filtered sampling at 1:1.

## 5. Transitions (new; not yet built)
- **Menu opens, t=2.22–2.48 s, ~260 ms:**
  - a **water splash** of light-cyan blobs and bubbles bursts over the game view;
  - the screen becomes blue water with white vertical light pillars;
  - then the white layer and Makoto cut in.
- **Submenu entry, t=14.22–14.48 s, ~270 ms:** after confirm, a **navy blot** grows from the left across the screen, and the whole frame turns deep blue under it. The party list then slides in on top. This matches the Godot recreation's blot mask.
- **Port:** two full-screen mask shaders on `compMat`:
  - **splash:** noise blobs + bubble circles, with a progress uniform;
  - **blot:** an expanding noisy circle from the left, with a navy multiply inside.
  - Both are driven by the existing `menu:confirm` / load events.

## 6. Already right (keep)
- The jacket/trousers outline, the hair outer/inner split, the black tie, the light ghost silhouette, shard particles and per-menu poses all match the frames.
- The author confirmed: "clothes and the white shirt render well". Only the shading inside them is wrong.
