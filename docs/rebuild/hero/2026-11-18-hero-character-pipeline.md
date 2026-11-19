# Hero character: brief and render pipeline

Status: direction decided 2026-11-18 (original 3D character made in VRoid Studio, rendered with three-vrm). No own model yet.
Prototype running 2026-11-18: `~/Projects/Experiments/atelier-hero-vrm/` (hybrid roles, 6 pose/camera presets, water RT, light ghost, shards), using pixiv's `VRM1_Constraint_Twist_Sample` (VRM Public License 1.0, modification/redistribution allowed). Swap in the VRoid character with `?model=`.
Supersedes the Live2D post-process prototype (`~/Projects/Experiments/atelier-hero-l2d/`, private, Azur Lane art).
Design authority: `~/Projects/Tools/atelier-ds/DESIGN.md`.

## Why we restart here

The Live2D prototype proved the look (gradient map to the scene palette, XDoG lines, caustic shimmer, hard cast shadow, close tilted crop) but hit limits that tuning cannot fix:

| Limit | Cause |
|---|---|
| Hair, skin and cloth fall into the same tone | a post-process only sees pixel brightness, not materials |
| Glossy highlights become cyan streaks, painted strokes become "lines" | the source is a painting with soft gradients |
| "Light from the surface" is a fake overlay | shading is baked into the texture; it cannot be relit |
| Cannot ship | third-party IP (Manjuu/Yostar) |

Persona 3 Reload builds "a 3D model made exclusively for the UI" with its own shading ([Famitsu via Persona Central](https://personacentral.com/p3r-interview-menu-ui/)). The style must live in the source, not be painted on afterwards.

> **Update after the teardown (`2026-11-18-p3r-menu-teardown.md`):** the P3R-style menu character is **unlit**, with a
> flat white/cyan/black texture and **transparent regions that show the water behind it**, plus a Fresnel edge blend.
> That replaces the per-material toon lighting below as the primary approach; toon ramps stay a fallback.
>
> **Superseded by the frame analysis (teardown §8): use a hybrid, one shader class per material.**
>
> | VRoid material | Class | Implementation in three-vrm |
> |---|---|---|
> | Face skin | cel 2-tone + SDF face shadow | custom ShaderMaterial: white / pale-cyan, threshold from an SDF map driven by the head-space light angle; smooth face normals |
> | Body skin, shirt, headphones | cel 2-tone + cyan rim line | MToon: shadeColor pale cyan, shadingToony 1, shift for a hard step, rim cyan |
> | Jacket, trousers | flat deep blue, see-through | custom: flat `sea-deep`, mixed with the water render target (screen UV) at alpha ≈ 0.35–0.6, Fresnel → cyan rim |
> | Hair | 3-step ramp + partial see-through | MToon with nearest-filtered ramp (navy/blue/cyan) + the same water mix at a lower alpha |
> | Tie (our accent item) | flat ink | unlit black; the one solid dark on the figure |
> | Eyes | flat | unlit texture |
> | Outline | inverted hull | MToon outline, width from a vertex-painted mask (thin face/fringe, thick silhouette) |
>
> - Replace the dark cast shadow with a **light ghost silhouette** (flat paper-white at ~50 % alpha, offset).
> - One **pose + camera preset per menu item** (table in teardown §8.4).
> - Add drifting **shard particles** in pink/red/blue in front of the figure.
> - The party-portrait mode (grayscale cel + one signature color) is a second render mode for about/profile pages.

## Pipeline

```
VRoid Studio (author) --export--> .vrm --three-vrm--> per-material toon shader --> render target
                                                                                   |-> ambient post (atelier-ds/ambient: caustics, optional lines)
                                                                                   |-> silhouette pass -> hard cast shadow
```

1. **Per-material palette, not luminance:** each material gets its own 2-3 tone ramp from DS tokens.
   - skin: paper (lit) / mist (shade)
   - hair: cyan (lit) / deep (shade) / navy (core shadow)
   - clothes: sea / navy; one accent item: warm red
   - eyes: cyan iris, ink pupil
2. **Real light from the surface:** a directional light from above-front; toon ramp with hard steps (nearest-filtered gradient map); the top of the figure burns to paper-white so it melts into the white layer.
3. **Ink outline:** inverted hull (MToon outline or our own), 1-2 px at hero scale, ink or navy.
4. **Hard cast shadow:** a second render of the silhouette in one flat color, offset down-right (atelier-ds `shadowOffset`).
5. **Water:** caustic shimmer from `atelier-ds/ambient` over the darker tones; hair and cloth on spring bones float as if suspended.
6. **Menu coupling:** head and eyes look at the selected item (VRM look-at); one pose per menu item, blended over ~300 ms; a small reaction on confirm.
7. **Camera:** close crop on face and upper body, tilted with the shared lean, figure bleeding off the frame; the camera, not the model, frames each page.
8. **Fallbacks:** reduced motion = one still pose; no WebGL = a pre-rendered PNG of the same pose (made from the same pipeline).

## Character brief for VRoid Studio

Goal: a character that reads clearly in 3-4 flat tones per material.

- **Original design only.** No resemblance to Atlus, Azur Lane or other existing characters.
- **Silhouette first:** a shape you recognize in solid black. Hair with a few large clumps, not many thin strands; one strong accent shape (ribbon, headphones, hood).
- **Flat textures:** in VRoid, use plain colors; turn off or minimize painted shading, gloss and gradients on hair, skin and clothes. The shader adds shading.
- **Colors close to the palette:** hair dark blue or white, clothes white / navy, one small warm red item. Avoid colors far from blue (they will be remapped anyway, but closer is cleaner).
- **Modest outfit** that suits a portfolio audience (recruiters read this page).
- **Separate materials:** keep hair, skin, face, eyes, clothes, accent on different materials so the shader can assign tones.
- **Export:** VRM 1.0, textures ≤ 2048 px, polygon count reduced (VRoid export option), spring bones on hair and loose cloth.
- **License fields in the VRM:** set yourself as author; allow use only by you.

## What exists already and stays

- atelier-ds: tokens, menu, motion, input, HUD, water, and `ambient` (shader + tuned defaults `{"t1":0.21,"t2":0.34,"t3":0.49,"t4":0.56,"light":0.33,"lineLo":0,"lineHi":0.2,"lineHL":1,"rim":0,"rimR":7,"caus":1,"shadow":0.026,"shadowOp":0.9,"scale":1.3,"ax":0.44,"ay":0,"tilt":7}`).
- Framing and look targets from the tuned prototype (scale 1.3, face anchor x 0.44 / y 0, tilt +7°).

## Open questions

- VRoid Studio has no native Linux build; Proton/CrossOver compatibility is unverified ([Steam](https://store.steampowered.com/app/1486350/VRoid_Studio/), [CrossOver listing](https://www.codeweavers.com/compatibility/crossover/media/vroid-studio)). A Windows machine may be needed.
- A test VRM for building the pipeline before your character exists: the three-vrm docs use `VRM1_Constraint_Twist_Sample.vrm`; its license must be checked before use. VRoid "CC0 sample" claims on OpenGameArt are unverified.
- Poses: author them in VRoid (limited), use `.vrma` clips, or set bone rotations in code.
