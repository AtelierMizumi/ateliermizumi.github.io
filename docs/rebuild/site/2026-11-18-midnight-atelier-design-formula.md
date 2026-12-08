# Midnight Atelier: design formula (v2, detailed)

> **Scope note (2026-11-18):** the site-wide and cross-project rules now live in the shared design system,
> `~/Projects/Tools/atelier-ds/DESIGN.md` (tokens, components, page types, input, motion, distribution).
> This file stays as the **blog hub / home menu** spec and must not contradict it.

Status: agreed direction 2026-11-18, detailed after research round 3. Supersedes v1 of this file.
Goal: **the most satisfying site to use** ("phê nhất"): every input answers at once, every screen reads at a glance, one memorable moment per visit, nothing that slows reading.

Reference implementation: `docs/rebuild/prototypes/home-motion.html` (private preview: claude.ai artifact `GvvhHTfrD8tTMVQVJUm7M9`).
Figma: file `unBLMMIUw8vyLkGQ5ToYHR`, frames `Home / v3` (11:3), `Home / v3 · mobile` (13:2).
Research: `2026-11-18-ux-direction-research.md` and §15 below.

Evidence labels used in this file: **[src]** taken from a cited source, **[measured]** computed or tested here, **[decision]** agreed with the author, **[proposal]** my recommendation, not yet agreed.

---

## 0. What "phê" means here (testable)

| Feel | Target | How we check |
|---|---|---|
| Instant | visual response to any input in the next frame (≤ 16 ms); action feedback ≤ 100 ms | DevTools Performance, INP < 200 ms |
| Smooth | 60 fps on the home scene on a mid laptop; no long tasks during transitions | Performance panel, frame chart |
| Legible | text ≥ 4.5:1, large display ≥ 3:1 against the actual pixels behind it | contrast tool on screenshots, §3.1 table |
| Learnable | first-time visitor can say "dev blog/portfolio" and pick a menu item in 5 s | 5-second test, 5 people |
| Controllable | mouse, touch, keyboard, gamepad, screen reader all reach everything | §8 checklist |
| Memorable | one signature moment per visit (the clock), not ten small ones | design critique |
| Calm when reading | article pages: zero 3D JS, no tilt, no ambient motion | Lighthouse, bundle check |

## 1. Concept

**Underwater at midnight, looking up at a sunlit surface.** [decision]
The site is an atelier at the bottom of the sea; the clock marks the moment a new day starts. Water, bubbles, caustic light, the clock, the white character layer all come from this. Anything that does not is cut. [decision: ink strokes, triangles, pink shards were removed for this reason]

Source of the idea: Persona 3 Reload's UI is built on "flowing water and bubbles" and a protagonist "sinking into water", with a model made for the menu to feel "suspended in air" [src: Automaton]. We take the principles, never the characters, logos or assets (Atlus IP).

## 2. Ten rules

1. **One concept drives every visual.** If you cannot say how an element comes from the water/midnight idea, remove it.
2. **Depth in one hue.** Blues from void to cyan; richness from tonal steps, light and motion, not extra hues.
3. **One warm accent, small, meaningful.** Red marks only *where you are* or *what is live*: menu cursor, second hand, HUD tick. Never stripes, never through text. [decision]
4. **Two worlds per screen.** High-key white layer vs deep-blue scene. The contrast between them is the composition.
5. **Everything leans "/".** Panels, white-layer edge, menu (−9°), wedge, italics. One direction of travel per screen.
6. **Text over water always gets help.** A dark plate, a hard offset shadow, or a scrim, chosen by the contrast table (§3.1).
7. **Motion answers people.** Ambient motion is slow and peripheral; fast motion only follows an input or a page change. [src: frontend-design skill; UX in Motion]
8. **One object carries each transition.** The clock finds your time, its second hand wipes the screen, the dial lands in the HUD. Hand objects across screens; do not cross-fade unrelated screens.
9. **Game-grade input, web-grade access.** Console-style navigation that never breaks Tab, screen readers or touch.
10. **Reading pages are calm.** The spectacle lives on `/` and `/projects/*`; articles are typography first.

---

## 3. Graphics

### 3.1 Color

| Token | Hex | Role |
|---|---|---|
| `void` | `#030A2A` | page ground, deepest water |
| `navy` | `#061A6E` | hard shadows under text and buttons, deep water |
| `deep` | `#0A2BB0` | hour hand, loading type |
| `sea` | `#1D7BFF` | mid water, weekday on loading |
| `cyan` | `#62E6FF` | light lines, weekday badge, bubbles |
| `mist` | `#CFE4FF` | secondary text on dark |
| `paper` | `#F7FBFF` | white layer, selected wedge, round buttons |
| `ink` | `#05060F` | text on paper, selected label |
| `warm` | `#FF2D2D` | the only accent |
| `pink` | `#FF7AD0` | edge behind the selected wedge only |

Contrast, WCAG 2.x ratio [measured]:

| Pair | Ratio | Verdict |
|---|---|---|
| paper on void | 18.7 | any text |
| mist on void | 15.0 | any text |
| cyan on void | 13.2 | any text |
| ink on paper | 19.4 | any text |
| ink on cyan (weekday badge) | 13.7 | any text |
| warm on void | 5.2 | text OK |
| warm on paper | 3.6 | large text / UI only |
| paper on mid water `#0B4DE0` | 6.4 | any text |
| paper on bright water `#1A8CFF` | 3.2 | large only, **needs plate/shadow for small text** |
| mist on bright water | 2.6 | **fails**: never put mist text on bright water |

**Menu tints: the v1 tints fail on mid water** [measured]: `#3FB2FF` 2.9, `#4C8DFF` 2.1, `#6F86FF` 2.1 (large text needs 3.0). Replace with [proposal]:

| Item | Old | New | On mid water |
|---|---|---|---|
| 1 | `#FFFFFF` | `#FFFFFF` | 6.4 |
| 2 | `#7FF0FF` | `#8FF4FF` | 5.3 |
| 3 | `#4FD2FF` | `#6FE0FF` | 4.4 |
| 4 | `#3FB2FF` | `#9FD8FF` | 4.4 |
| 5 | `#4C8DFF` | `#B9C2FF` | 3.9 |
| 6 | `#6F86FF` | `#A3B4FF` | 3.3 |

And keep the menu zone over mid/deep water: a soft radial scrim of `void` at ~35% behind the menu so the brightest caustics never sit under menu text. Nothing in the menu passes over bright surface water (≥ `#1A8CFF`).

Color rules:
- Semantic colors (success/error) do not exist on the home screen. If needed elsewhere, they are not the accent.
- Gradients only where the concept supplies them (water depth, light falloff). No decorative gradient washes.
- Figma variables still hold the earlier palette (`accent/warm` = `#FF4D2E`): update before handoff.

### 3.2 Typography

| Role | Face | Weights | Use |
|---|---|---|---|
| Display | Barlow Condensed | 800/900 italic | menu, HUD date, giant name, loading date |
| Body | Be Vietnam Pro | 400, 600, 800 italic | descriptions, help, all Vietnamese running text |
| Utility | JetBrains Mono | 400, 700 | time, counts, status, code |

All three cover Vietnamese diacritics (checked in Figma). The author's name is written without diacritics: `MINH THUAN`. [decision]

Scale (desktop / mobile):

| Token | Size | Line-height | Tracking | Use |
|---|---|---|---|---|
| `display-xl` | clamp(120px, 22vh, 230px) | 0.8 | −0.02em | giant vertical name |
| `display-l` | clamp(44px, 8.4vh, 96px) / 38–64px | 0.84 | −0.015em | menu items |
| `display-m` | 68px / 46px | 0.86 | −0.02em | HUD date |
| `title` | clamp(30px, 4.6vh, 46px) | 1.0 | −0.02em | selected-item description |
| `body` | 16–18px | 1.6 | 0 | articles (≤ 70 characters per line) |
| `meta` | 12–13px mono | 1.5 | 0 | time, counts |

Type rules:
- Display is uppercase, italic, tight. Never set running text in display.
- Menu leading 0.8 so words overlap a little (the Persona cascade); hit targets come from padding, not line-height.
- Body copy in Vietnamese: check diacritics on every new face at every weight before adopting.
- Text splitting for kinetic type: split only to words, not letters, and keep a single accessible text node for screen readers; letter splitting breaks reading and translation [src: Adrian Roselli; GSAP SplitText docs].

### 3.3 Shape language

- **Slant:** parallelograms with an 8–16 px offset. Wedge: `polygon(0 88%, 100% 0, 94% 100%, 0 100%)`.
- **Radius:** 0 everywhere, **except** round input buttons (full circle). No pills, no `rounded-lg` cards.
- **Hard shadows:** `3px 3px 0 navy` under text on water; `2px 2px 0 navy` under round buttons; `4px 4px 0 rgba(6,26,110,.5)` under the flying clock. No soft grey drop shadows.
- **Plates on water:** `rgba(3,10,42,.72)` + `backdrop-filter: blur(10px)` + 1 px inner line `rgba(98,230,255,.35)`, slanted left edge.
- **Borders:** 2 px solid ink only on paper objects (count box, replay button).

### 3.4 Iconography

- Grid 24 × 24, live area 20, stroke **3.2**, round caps and joins, no fills except solid glyphs (D-pad).
- Draw as inline SVG, never font glyphs (font glyphs sit off-center and are too thin). [decision]
- One glyph per circle; circle 32 px desktop, 26 px mobile; glyph 20/16 px; optical center checked by eye on arrows (shift 0.5 px if needed).
- Input prompt sets follow the device used last:

| Set | Navigate | Confirm | Back |
|---|---|---|---|
| Keyboard | ↕ arrows | ↵ (Enter) | ↶ (Esc) |
| Xbox / generic | D-pad | A, green `#2E9E3A` | B, red `#E5484D` |
| PlayStation | D-pad | ✕, blue `#2F6CF6` | ○, red `#E5484D` |
| Nintendo | D-pad | A (right face) | B (bottom face) |

Console colors are recognizable conventions, not our accent; they appear only inside prompt circles.

### 3.5 Character art (the hero slot) [proposal, art not yet sourced]

- Must be **original or licensed**. Persona and Azur Lane art never ship. [decision]
- Style: high-key white render, black ink line art (outer line ~2× inner), cyan/blue cel shading in 2 tones, hair and cloth floating upward, face-up sinking pose.
- Deliver as layered PNG/WebP with alpha: `body`, `hair-front`, `hair-back`, `cloth`, `shading`, `line` so we can parallax and sway layers.
- Sizes: 1600 px tall master; ship AVIF/WebP at 1× and 2×; ≤ 250 KB per visible layer set on mobile.
- If 3D later: `MeshToonMaterial` with a 2–3 step `gradientMap` using nearest filtering for hard cel bands, outlines via inverted hull or `OutlineEffect`; screen-space outline passes have been reported blurry, test first [src: three.js docs and forum].
- Ambient on the art: slow sway (6–8 s), water pattern multiplied at ~16%. No blinking UI over the face.

### 3.6 Water and effects

- WebGL fragment shader at real resolution, DPR capped at 1.5; never half-res. [decision]
- Caustics: animated Voronoi edges (F2 − F1); line width ~0.05 cell units, anti-aliased with a ~1 px `smoothstep`; second cel tone at ~0.20. Crisp like anime drawing. No `floor()` posterize (caused pixelated banding). [decision]
- Gradient: deep at the bottom to bright at the surface; caustics only in the top ~55%.
- Light shafts: hard-edged angular bands from above-right, ≤ 16% strength.
- Bubbles: 2D canvas, 1 per ~40 px of width, radius 2–13 px, cyan stroke 1.3 px, highlight dot on r > 5; rise speed scales with size; wobble ±0.8 r.
- Pause rendering when the tab is hidden and when the canvas is off screen; under reduced motion draw one static frame.
- The white layer multiplies a downscaled copy of the water at 16% with 0.6 px blur so it shimmers without looking noisy.

---

## 4. Layout

Desktop (≥ 1024 px):

```
+------------------------------------------------------------+
| [count box]                                [HUD: clock date]|
|  M |                                                        |
|  I |  white layer        PROJECTS   <- selected, wedge      |
|  N |  (art slot)           JOURNAL                          |
|  H |                     ARCHIVE                            |
|  T |                         TAGS          water (WebGL)    |
|  H |                    ABOUT                               |
|  U |                        CONTACT                         |
|  A |                                     Description ______ |
|  N | [replay]                         (o)Chọn (o)Mở (o)Về   |
+------------------------------------------------------------+
```

- White layer: `polygon(0 0, 44% 0, 33% 100%, 0 100%)`; menu anchored at 41% / 19%, rotated −9°.
- Menu x offsets (em): 0, .9, .25, 1.3, .55, 1.6: irregular on purpose, read as a cascade.
- Corners are fixed homes: count top-left, HUD top-right, description + prompts bottom-right, utility bottom-left. Things never swap corners between screens.
- Mobile (< 760 px): white layer narrows to `polygon(0 0, 38% 0, 24% 100%, 0 100%)`, count box and art slot hide, menu 38–64 px, prompts 26 px. [proposal: test a top-band white layer variant on phones]
- Respect safe-area insets on every fixed corner element.

---

## 5. Motion

### 5.1 Principles we use (UX in Motion vocabulary) [src: Willenskomer]

| Principle | Where we use it |
|---|---|
| Easing | every move; nothing linear except the quartz tick |
| Offset & delay | menu cascade 55 ms stagger |
| Parenting | wedge, edge and cursor move with the selected word |
| Transformation | second hand → screen-wide hand → wipe edge |
| Masking | conic mask reveals home behind the hand |
| Cloning / shared element | loading dial → HUD mini clock |
| Dimensionality | tilt, overlap and the "/" lean give depth without 3D |
| Parallax | [proposal] art layers and water at different speeds on pointer/gyro, ≤ 8 px |

Game-feel ("juice") rules [src: game-feel guides, summarized]: anticipation before big moves, overshoot then settle (follow-through), feedback in 50–100 ms, screen shake almost never (we use none on the web).

### 5.2 Tokens

| Token | Value | Use |
|---|---|---|
| `dur-instant` | 80 ms | press flash, hover color |
| `dur-quick` | 160–200 ms | selection wedge, cursor in, prompt swap |
| `dur-base` | 260 ms | menu item entry, HUD appear, mini-clock pop |
| `dur-emph` | 400–560 ms | page transition, clock flight |
| `dur-hero` | 760 ms | clock wipe |
| `stagger` | 55 ms | lists |
| `ease-snap` | `cubic-bezier(.2,.9,.25,1.25)` | selections and entries (small overshoot) |
| `ease-out` | `cubic-bezier(.05,.7,.1,1)` | entering, emphasized decelerate (M3 value per secondary sources; verify) |
| `ease-inout` | `cubic-bezier(.65,0,.35,1)` | wipes, flights |
| `ease-back` | back-out c = 1.4 | clock hands landing |
| `repeat-delay / rate` | 380 ms / 110 ms | held navigation |

### 5.3 Choreography

**First visit intro** (~3.5 s, skippable with Enter/Space/Esc/any face button):

| t (ms) | Event |
|---|---|
| 0 | white loading screen, text and date visible at once (LCP is text) |
| 0–1500 | hands travel from 12 to the viewer's local time (minute +1 turn, second +2), back-out; digital time counts up; timezone shown |
| 1500–2150 | quartz ticks, 1 s steps |
| 2150–2910 | second hand becomes a screen-wide red hand; one 360° sweep reveals home through a conic mask |
| ~2570 | menu items enter (−60 px, skew, 260 ms, 55 ms stagger); HUD plate appears |
| 2910–3470 | dial flies on an arc into the HUD mini clock (560 ms), then pops 1.35 → 0.92 → 1 and the plate flashes |

**Later page changes** [proposal]: no clock intro; one slash/sweep under 400 ms using the View Transitions API, with the HUD clock as a persisted shared element.

**Selection change:** wedge opens from the left (200 ms), pink edge 30 ms later, cursor slides in (180 ms) then bobs (0.9 s loop); label scales 1.24 and rotates −5° with `ease-snap`; description below swaps text instantly.

**Confirm:** 80 ms brightness flash on the item, then the page transition. **Back:** cursor jumps to item 1.

### 5.4 Implementation rules

- Animate only `transform` and `opacity` on DOM elements; they run on the compositor and keep the main thread free for input [src: web.dev]. `filter`/`clip-path` only on short, small moments (wedge, flash).
- WAAPI or CSS for UI; GSAP only if a timeline needs it (spec stack lists GSAP); one library, not two.
- `will-change` only on elements while they animate.
- Page transitions in Astro: View Transitions with `transition:persist` for the canvas island; note CSS animations restart even on persisted elements, and cross-document (zero-JS) transitions cannot persist DOM [src: Astro docs]. Firefox support for cross-document view transitions was missing at the time of the source; provide a plain navigation fallback [src: caniuse].
- No animation blocks input: any intro is skippable and the menu is focusable as soon as it is visible.

### 5.5 Reduced motion and pausing

- `prefers-reduced-motion: reduce`: hands set instantly, 150 ms fade, one static water frame, no bubbles, no wedge animation, no cursor bob. This satisfies SC 2.3.3 style needs [src: W3C Understanding 2.3.3].
- The water and bubbles loop forever; looping content running alongside other content needs a visible **pause** control (SC 2.2.2, Level A) [src: W3C/secondary]. **Gap in the prototype**: add a small pause toggle near the replay button. [proposal]

---

## 6. Interaction and input

### 6.1 Map

| Device | Navigate | Confirm | Back | Other |
|---|---|---|---|---|
| Keyboard | ↑↓, W/S, J/K; Home/End; 1–6 jump | Enter, Space | Esc | Tab works normally |
| Mouse | hover selects | click | n/a | |
| Touch | tap selects + opens | tap | browser back | targets ≥ 44 px tall |
| Gamepad (standard mapping) | D-pad 12/13, left stick Y > 0.55 | button 0 (1 on Nintendo) | button 1 (0 on Nintendo) | 9 Start replays intro |

Gamepad notes: the standard layout puts the primary button at index 0 [src: W3C Gamepad]; Nintendo puts "A" on the right face, so we swap confirm/back for vendor `057e`. Vendor from `gamepad.id`: `054c` Sony, `057e` Nintendo, otherwise Xbox. Verified by the author on a local file. In the artifact iframe the Gamepad API may be blocked by permissions policy.

### 6.2 Focus and state

- Focus always selects, so the wedge + cursor is the focus indicator; no extra outline on menu items. Other controls keep a visible 2 px outline.
- After the intro, focus moves to the first menu item (without scrolling).
- Prompts swap to the device used last, with a 180 ms fade; never show keyboard prompts to a gamepad user.
- Screen readers: `nav` has an accessible description of the shortcuts; the description area is `aria-live="polite"`; decorative canvases are `aria-hidden`.

---

## 7. Sound [proposal, not built]

- Off by default, one visible toggle, remembered per viewer. No interaction depends on sound; every cue has a visual twin [src: UI sound guides].
- Start `AudioContext` only after a user gesture (browser autoplay rules).
- Synthesized, short (< 120 ms), low volume: move tick, confirm "bloop" (water), back thud, intro second-hand ticks.

## 8. Accessibility checklist

- [ ] Every text pair meets §3.1 against the real pixels behind it (check screenshots, not tokens only).
- [ ] Keyboard reaches everything; no traps; skip intro works.
- [ ] Reduced motion path tested; pause control for ambient loop.
- [ ] Touch targets ≥ 44 px; menu works with one thumb on mobile.
- [ ] Screen reader reads menu labels once (no letter-split text), announces description changes politely.
- [ ] Zoom to 200% without loss; HUD does not cover menu.
- [ ] Language `vi`, diacritics render in every face.

## 9. Performance budget

| Item | Budget |
|---|---|
| Article pages | 0 KB 3D JS; LCP < 2.0 s on Lighthouse mobile |
| Home first paint | text + menu visible before any canvas; shader and Three.js load after first paint |
| Home JS (excluding Three) | ≤ 60 KB gzip [proposal] |
| Frame time | ≤ 16 ms at 1440 × 900, DPR 1.5 cap |
| Interaction | INP < 200 ms |
| Images | hero layers AVIF/WebP, ≤ 250 KB per set on mobile |

Measure and record in `docs/rebuild/evidence/` (Lighthouse + bundle size). No claims without numbers.

## 10. Reading pages (articles)

- No tilt, no ambient motion, no canvas. Background `void`, text `paper`/`mist`, body Be Vietnam Pro 17–18 px, 1.6 line-height, ≤ 70 characters.
- Keep identity through small things only: HUD clock (persisted), slanted section markers, red cursor beside the active TOC item.
- Code blocks: JetBrains Mono, dark plate, no hard shadow.
- Images and charts follow the `tech-blog-visual` skill.

## 11. UI copy

- Vietnamese, short verbs: "Chọn", "Mở", "Về", "Xem dự án". Menu labels stay English uppercase (they are section names and match URLs).
- Descriptions say what happens: "Đọc bài mới", not "Khám phá".
- Real counts only ("14 bài"); update from content, never hard-code in production.

---

## 12. Skills and tools to use (and when)

Installed:

| When | Skill / tool |
|---|---|
| New screen or big visual change | `frontend-design` (plan → review vs brief → build → critique), then `design:design-critique` |
| Before any release | `design:accessibility-review`, `a11y-debugging`, contrast check like §3.1 |
| Building in Figma / motion in Figma | `figma-use`, `figma-use-motion`; code from Figma motion via `figma-implement-motion` |
| Shaders in Figma | `figma-shaders` |
| Performance | `web-perf`, `debug-optimize-lcp` |
| Blog content | `tech-blog-visual`, then `humanizer` |

Found online, **not installed** (third-party text: read fully before installing, per CLAUDE.md): `raphaelsalaja/userinterface-wiki` "sounds-on-the-web", `greensock` "gsap-skills", `dylantarre/animation-principles` game-designer.

## 13. Workflow per screen

1. Write the screen's one job and its one signature moment.
2. Sketch in Figma at 1440 and 390; check against the ten rules.
3. Contrast check on a screenshot over the real water.
4. Prototype motion in HTML (tokens from §5.2), then review by feel: input → response in a frame?
5. Reduced-motion and keyboard/gamepad pass.
6. Measure (Lighthouse, frame time), record evidence.
7. Critique: remove one accessory before shipping [src: frontend-design skill].

## 14. Do and don't

| Do | Don't |
|---|---|
| Red only on the live/selected thing | Red stripes through text |
| Plate, shadow or scrim for text on water | White or mist text on bright caustics |
| Decoration from the water concept | Sprites, shards, ink strokes "for energy" |
| SVG icons, one glyph per circle | Font glyphs, horizontal pills |
| Hand one object across screens | Cross-fade unrelated screens |
| Skippable intro, first visit only | Clock intro on every navigation |
| Split kinetic text by words | Split by letters |
| Transform/opacity animations | Animating layout properties |

## 15. Sources

- Automaton, "Persona 3 Reload's viral 'sexy UI'": https://automaton-media.com/en/news/20240207-26873/
- DTF, UI designers on P3R menus: https://dtf.ru/games/2472935-odni-iz-samyh-seksualnyh-menyushek-v-istorii-ui-dizainery-i-igroki-o-persona-3-reload
- Fan recreation (Godot): https://breadpack.itch.io/persona-3-reload-ui
- UX in Motion (Willenskomer), summaries: https://uxmag.com/articles/creating-usability-with-motion-the-ux-in-motion-manifesto , https://blog.adobe.com/en/publish/2016/11/08/redesigning-the-12-principles-of-animation-for-motion-design
- web.dev, high-performance CSS animations: https://web.dev/articles/animations-guide ; animations and performance: https://web.dev/articles/animations-and-performance
- Astro view transitions: https://docs.astro.build/en/guides/view-transitions ; caniuse cross-document: https://caniuse.com/cross-document-view-transitions
- W3C Understanding SC 2.3.3: https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions ; technique C39: https://www.w3.org/WAI/WCAG22/Techniques/css/C39
- W3C Gamepad: https://www.w3.org/TR/gamepad/
- Material 3 easing (secondary, verify on m3.material.io): https://m3.material.io/styles/motion/easing-and-duration/tokens-specs
- three.js toon outline: https://threejs.org/docs/pages/ToonOutlinePassNode.html ; forum on cartoon outlines: https://discourse.threejs.org/t/how-to-create-this-smooth-cartoon-style-with-outlines-in-three-js/60862
- Text splitting and accessibility: https://adrianroselli.com/2026/02/you-know-what-just-dont-split-words-into-letters.html ; https://gsap.com/docs/v3/Plugins/SplitText/
- UI sound: https://www.awwwards.com/being-smart-with-sound.html
- Game feel (practitioner guides, weak evidence): https://www.gameanalytics.com/blog/squeezing-more-juice-out-of-your-game-design

## 16. Open items

1. Character art: source original/licensed art to the spec in §3.5.
2. ~~New menu tints + menu scrim~~ done in the prototype 2026-11-18 (Figma variables `menu/tint-1..6` added; the Figma frames still use `text/primary` for menu text).
3. ~~Pause control for the ambient water~~ done: "Dừng nước" toggle, `aria-pressed`, remembered per viewer, hidden under reduced motion.
4. Intro on first visit only, later navigations ≤ 400 ms (§5.3) [proposal].
5. ~~Figma variables~~ done: existing variables set to §3.1; added `text/ink`, `accent/pink`, `shadow/navy`, `menu/tint-*`. The v3 frames were drawn with older literal colors and need a re-bind pass.
6. Design `/projects/<slug>` and the article page in this system.
7. Sound (§7), parallax (§5.1) only after the above.

> **Amendment 2026-11-19:** superseded in part by `2026-11-19-site-rebuild-master-plan.md` (see its "Supersedes" table). The plan wins where they differ.
