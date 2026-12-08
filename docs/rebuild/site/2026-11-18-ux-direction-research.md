# Midnight Atelier: UX/UI direction research (v3 brief)

Status: research synthesis, 2026-11-18. No design decision locked. Supersedes the palette-only approach in Figma `Home /` (v1) and `Home / v2`.

## Why v1 and v2 failed (author feedback: "thô, AI, một màu, trung bình")

| Symptom | Likely cause (my diagnosis, not measured) |
|---|---|
| "AI quá" | Default Inter, soft gradients, centered monogram: the statistical-average dark UI. No personal asset in it. |
| "Một màu" | One hue family at similar saturation, no tonal depth, no texture, no contrast accent. |
| "Trung bình" | Nothing in the hero is specific to this person or project. The M is a placeholder glyph. |
| "Thô" | Flat vectors with no layering, no grain, no real typographic system, no motion. |

## What the research found

Verified against a source I opened or saw summarized, with source quality noted.

1. **Persona 3 Reload's UI is concept-first, with the water idea driving everything.** Art director Kumagai describes the "sea of the protagonist's mind", and a **3D protagonist built specifically for the menu**, expressing "suspended in air". Source: [Automaton: P3R "sexy UI"](https://automaton-media.com/en/news/20240207-26873/) (good, interview-based; only the headline was fetchable in an earlier pass). Takeaway: the hero is a *character in a space*, not a logo.
2. **Persona 5 keeps one accent on purpose.** Per Atlus's CEDEC 2017 talk as reported by [Siliconera](https://www.siliconera.com/?p=668266): no sub-colors except HP/MP, to protect the red. It is *discipline in hue, richness in everything else*: heavy condensed type at sharp angles, ransom-note collage lettering (Suto cited Sex Pistols covers), animated 3D model poses. Sources: [mechanicsofmagic](https://mechanicsofmagic.com/2022/04/23/visual-design-of-games-persona-5/) (secondary), [The Star](https://www.thestar.com.my/tech/tech-news/2024/10/20/exuberant-video-game-menus-designed-with-da-vinci-in-mind).
3. **Even Atlus finds this style costly.** The series director says the flashy menus are ["actually really annoying" to design](https://www.pcgamer.com/games/rpg/persona-series-director-says-atluss-flashy-menus-are-actually-really-annoying-to-design). Scope warning: a full Persona-grade UI is not a weekend job.
4. **One critique worth keeping:** [one critic](https://medium.com/theuglymonster/can-persona-5s-ui-be-justified-by-its-style-076c3c6c530b) argues the style hurts legibility. Blog reading pages must not copy it.
5. **Web 2026 trend sources (agency blogs, opinion):** neo-brutalist hard-offset shadows and thick outlines, kinetic typography, hand-drawn or anti-grid reactions to "AI polish" ([DesignRush](https://www.designrush.com/agency/website-design-development/trends/web-design-trends), [Line25](https://line25.com/articles/web-design-trends-2026/)). They do **not** say dark mode or gradients are bad; they say *expressive* beats *polished*. Treat as direction, not evidence of what works.
6. **Technique references for the build:** Astro + GSAP + page transitions: [Joffrey Spitzer](https://tympanus.net/codrops/2026/02/18/joffrey-spitzer-portfolio-a-minimalist-astro-gsap-build-with-reveals-flip-transitions-and-subtle-motion/), [Stas Bondar](https://tympanus.net/codrops/?p=89194). Note these are style-neutral; no source found a Persona-style web build.

Not found: official Atlus shape/animation specs or font names (the font articles are SEO pages; ignore them).

## Reading of the evidence (my inference)

- "One color" is **not** the problem Atlus avoids; flatness is. P3R's richness comes from *tonal layering of one hue* (deep, mid, bright, white), translucency, imagery (water, bubbles), a character, and constant motion.
- **Correction (2026-11-18):** an earlier draft called the mizu-l2d character "original". That was wrong. The models are **Azur Lane third-party IP (Manjuu/Yostar)**; the mizu-l2d README says they are excluded from the repo "for personal local use only". The *renderer* (mizu-l2d) is the author's work; the *character art* is not.
- Consequence: the character may appear only as a **private placeholder** in Figma mockups. The public site needs original or licensed art in the same slot (warm character art against a cool UI is the composition lesson to keep).
- A letter M was the weakest possible hero. Recommendation: **a character/illustration is the hero; the M becomes a small mark.**

## v3 direction (proposal)

1. **Hero = mizu-l2d character in a water/glass scene**, with layered blues (4+ tonal steps), translucent glass panels, bubble particles, grain overlay.
2. **Menu** stays slanted/stepped (this part worked in v2), but gets motion: slash-wipe selection, staggered entry, hard-offset shadow that animates.
3. **Typography**: replace default Inter for display. Candidates to test (none verified as Persona-like): a heavy condensed sans for display plus Inter for body. Collage lettering used sparingly on section titles only.
4. **Color**: keep blue family as the identity. Add **one small warm accent** (candidate: pale yellow `#FFE27A`) for tiny highlights only. P3's original used a yellow accent per one 2006 preview, but exact usage is **unverified**.
5. **Motion language** (from the research): chunky, snappy entries; slow floating ambient loop on the character; `prefers-reduced-motion` collapses to cross-fade.
6. **Reading pages are calm**: no glitch type or heavy motion in articles (per the legibility critique).

## v4 motion research (2026-11-18, round 2)

Sourced (Automaton, read via its WP JSON; DTF; itch.io):
- Main menu: "the protagonist is depicted sinking into water"; themes "flowing water and bubbles"; model built for the UI to feel "suspended in air". Other named animations: faces reflected on glass shards, cards flipping to reveal options. ([Automaton](https://automaton-media.com/en/news/20240207-26873/))
- UI team: lead Maki Hikiji, 10+ people, 7 designers; Atlus pays UI specialists well. ([DTF](https://dtf.ru/games/2472935-odni-iz-samyh-seksualnyh-menyushek-v-istorii-ui-dizainery-i-igroki-o-persona-3-reload))
- Fan recreation in Godot: Gaussian-blur shader, Montserrat, game controls arrows/space/esc. ([itch.io](https://breadpack.itch.io/persona-3-reload-ui); write-up unreachable, TLS error)
- **Not found in any source:** the loading clock / time-transition screen. Treat its description as the author's recollection.

Read from the author's reference screenshot (pause menu), my observation:
- Split screen: high-key white character layer (flat white + black ink lines + cyan shading) on the left, posterized deep-blue underwater scene on the right, caustic light at the top.
- Giant vertical type clipped by the left edge (black/grey).
- Menu: ~9 heavy italic words, rotated ~-8°, overlapping leading, staggered x, per-item tint from cyan to blue. Selected: black text, larger, red slash bar + white/pink wedge behind.
- Corners: small white box (wallet) top-left, party portraits top-right, item description + rule line and button hints bottom-right. Pink/purple glass shards float.

Applied in `../prototypes/home-motion.html` (no third-party art): midnight clock loading (second hand sweeps 23:59:10→00:00, date rolls to the next day), 3-band slash wipe, WebGL caustics looking up + posterized light rays, bubbles, white layer with the water pattern multiplied over it, art slot, cascading menu with wedge/slash selection, keyboard ↑↓/Enter/Esc, reduced-motion fallback.

## Validation plan (from the user-research skill, scaled to a personal site)

- **5-second test**, 5 people (2 beginners from the target readership, 2 recruiters or seniors, 1 designer friend): show the hero for 5 s, ask "what is this site, who made it, what would you click first?" Pass bar: 4 of 5 name "portfolio/blog of a developer" and click Projects or the character.
- **Preference test**: v1 vs v2 vs v3 screenshot, forced choice plus one sentence why.
- Measure after build: Lighthouse mobile LCP per the slice spec budget.

## Open decisions for the author

- Does the mizu-l2d character art have a license/ownership that allows public display on the site?
- Which of: (a) Live2D rendered in-page, (b) pre-rendered video/loop, (c) static art with CSS parallax. (a) is the most alive and the most costly to build and keep fast; (c) is the cheapest.
- Display font shortlist to test in Figma.
