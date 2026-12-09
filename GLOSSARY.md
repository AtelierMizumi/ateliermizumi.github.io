# Domain Glossary — Atelier Mizumi (`minhthuan.dev`)

Canonical domain terms shared across the portfolio shell, article reader, navigation model, and embedded 3D stage.

## CampBackdrop
The unified multi-pass P3R classroom and caustic water shader background rendered inside the `p3r-menu.minhthuan.dev/?embed=hero` WebGL2 stage. Replacing separate DOM/canvas water layers with `CampBackdrop` ensures character shadow blending matches the surrounding room with zero silhouette seams.

## Hero Stage
The persistent viewport-filling host container (`#atelier-stage-host`) that coordinates the real Makoto (`PC0051`) 3D iframe stage, fallback safe state, and screen-specific scene profiles across View Transitions.

## Scene Profile
The named mapping (`main`, `journal`, `post`, `projects`, `portfolio`, `music`, `lounge`, `about`, `archive`, `contact`, `config`) that determines which P3R screen camera, `CampBackdrop` theme, left white wedge, character pose/animation pair (`Start` -> `Loop`), and render mode (`default` vs `itemSilhouette`) are active for a route.

## KeyHelp
The interactive, clickable bottom-right input prompt bar mirroring P3R's footer guide. Displays context-sensitive actions (`Select`, `Open`, `Back`) that adapt glyphs to Mouse/Keyboard or connected Xbox, PlayStation, and Nintendo controllers.

## Smart Right-Click
Context-aware secondary-click Back navigation: right-clicking neutral UI regions, background panels, or the home dock acts as P3R Cancel/Back, whereas right-clicking selected text, code blocks, images, inputs, or external links preserves the browser's native context menu (`Shift + Right-Click` always forces the native menu).

## Reading Mode
The two-column article layout on `/posts/<slug>/` pairing a comfortable left-center prose column (with code copy and image lightbox tools) with a top-right Table of Contents / series sidebar, leaving the lower-right free for the Makoto character pose and KeyHelp bar.

## Dark Hour Preloader
The initial full-screen sweep clock overlay (`loading.ts`) that synchronizes its opening reveal with the Hero Stage readiness signal so the initial `CampTopStart` animation enters cleanly without exposing an unstyled flash.
