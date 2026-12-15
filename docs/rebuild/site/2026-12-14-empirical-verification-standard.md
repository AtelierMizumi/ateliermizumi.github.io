# Empirical Verification & Measurement Standard (Site Layer)

> Established 2026-12-14 to eliminate tautological tests and unverified visual transitions on `ateliermizumi.github.io`.

## 1. Root Causes of Prior Blind Spots

1. **Audio (`tests/sfx-samples.test.ts`)**: Normalized clips via 16x-loop Integrated LUFS (400 ms window + -70 LUFS gate). Because `0000_Sys_Cursor.ogg` is 597 ms long with only ~90 ms active transient, its Integrated LUFS dropped to `-21.5 LUFS`, causing `sampleGain()` to boost it to `-7.94 dB` — making the hover "Ting" `+3.6 to +8.1 dB` louder and harsher in the `2–5 kHz` band than `confirm`/`cancel`/`error`. The unit test only checked the algebraic identity `measured + 20*log10(gain) === expected`.
2. **Transitions (`tests/e1/transitions.spec.ts`)**: Inspected `document.getAnimations()` keyframe metadata without rendering or checking real viewport pixels. `.vt-blot-overlay` (`z-index: 9999`) was occluded behind the `::view-transition` Top Layer, LightningCSS stripped `0px -> 0` inside `@property --d1/--d2` (breaking the return radial wipe), and Astro `swapRootAttributes` cleared `data-makoto-active="1"` before the NEW snapshot.
3. **Framing (`/music/`)**: No Playwright check covered `/music/` with `#atelier-player` open; `e3/loading.spec.ts` aborted the Makoto iframe completely, and no bone-to-DOM intersection test existed.

## 2. Empirical Gates Enforced

1. **Audio DSP Audit (`scripts/audit-sfx-loudness.py` + `tests/sfx-samples.test.ts`)**:
   - Decodes actual `public/sfx/p3r/*.ogg` files at 48 kHz via `ffmpeg` and computes ITU-R BS.1770-4 `K_50ms`, IEC 61672-1 `A_100ms`, `2–5 kHz` bandpass energy, and 4x True Peak (`<= -1.5 dBTP`).
   - Enforces that hover/cursor `0000_Sys_Cursor.ogg` (`Eff_K50` in `[-27.0, -25.0] LUFS`) is at least `2.0 dB` quieter than `0001_ok_1.ogg` and `0002_cancel.ogg` (`[-24.5, -21.5] LUFS`), `Eff_2_5kHz(cursor) <= max(Eff_2_5kHz(action))`, and cursor choke prevents stacking on fast hover sweeps.
2. **Pixel & Topology Wipe E2E (`tests/e1/transitions.spec.ts`)**:
   - Captures real viewport pixels mid-transition (`t = 60..160 ms`) for both Forward (`/` -> subpage) and Return (`subpage` -> `/`).
   - Verifies progressive pixel coverage (not occluded behind Top Layer), `<= 320 ms` wall-clock completion (target `250 ms`), 2 distinct opposite-corner circular bubbles on Return (Top-Right larger than Bottom-Left), `data-makoto-active="1"` preserved across swap, and `back` SFX played strictly once.
3. **3D Bone-to-DOM Occlusion Gate (`tests/e7/music-framing.spec.ts`)**:
   - Queries `atelier:query-metrics` from the live `?embed=hero` iframe on `/music/` (`#atelier-player` open) and all hero routes at `1440x900` and `1280x720`.
   - Asserts `headBox` sits inside `[24, vw - 24] x [24, vh - 24]` and `intersectionArea(headBox, #atelier-player) === 0` and `intersectionArea(headBox, .scene__slab) === 0`.
