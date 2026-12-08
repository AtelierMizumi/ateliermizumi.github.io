// P3R menu water stack (docs/rebuild/2026-11-18-p3r-render-pipeline.md §1). Pure math, mirrored in the hero.js shaders.
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// layer 2: luma -> 5 constant steps (posterize + gradient map in one)
export const GRADIENT_STEPS = [[0, '#060A2B'], [.31, '#0C124C'], [.48, '#1B38F0'], [.77, '#3351FF'], [.81, '#FCFEFE']];
export function gradientMap(luma) {
  let c = GRADIENT_STEPS[0][1];
  for (const [o, h] of GRADIENT_STEPS) if (luma >= o) c = h;
  return rgb(c);
}

// layer 3: "seen through water"; the frame is scaled in by amp so the wave never samples outside it
export function warpUv([u, v], t, { amp = .02, waveLen = .08, speed = .5 } = {}) {
  return [amp + u * (1 - 2 * amp), amp + v * (1 - 2 * amp) + Math.sin(u / waveLen + t * speed) * amp];
}

// layers 5-6 update a few times per second, not every frame
export const steppedTime = (t, ups = 6) => Math.floor(t * ups + 1e-6) / ups;

// layer 5 mask (our own drawing): white above a hill-shaped surface edge, a soft drip ramp, black below
export const causticEdge = (u) => .68 + .05 * Math.sin(6.1 * u + 1.2) + .025 * Math.sin(15.7 * u);
export function causticMask1(u, v) {
  const e = causticEdge(u);
  if (v >= e) return 1;
  return Math.pow(smoothstep(e - .12, e, v), 2);
}

// layer 6 mask: the glint, a soft ellipse near the top right; horizontal streaks break up its edge, the core stays solid
export const GLINT = { cx: 1 - 432 / 1920, cy: 1 - 240 / 1080, rx: 256 / 1920, ry: 256 / 1080 };
export function causticMask2(u, v) {
  const d = Math.hypot((u - GLINT.cx) / GLINT.rx, (v - GLINT.cy) / GLINT.ry);
  if (d >= 1) return 0;
  const streak = .6 + .4 * Math.sin(v * 90 + Math.sin(u * 7) * 3);
  return (1 - smoothstep(.55, 1, d)) * (1 + (streak - 1) * smoothstep(.2, .9, d));
}
