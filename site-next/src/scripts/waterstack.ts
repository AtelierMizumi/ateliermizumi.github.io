// The P3R menu water stack, pure math (docs/rebuild/hero/2026-11-18-p3r-render-pipeline.md section 1). Mirrored by the shaders in water.ts.
// All colours are plain sRGB values: the canvas shows exactly these numbers (no colour-space conversion anywhere).
const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => x * (1 - t) + b[i] * t);

// layer 2: luma to 5 constant steps (posterize and gradient map in one)
export const STEPS: [number, string][] = [[0, '#060A2B'], [.31, '#0C124C'], [.48, '#1B38F0'], [.77, '#3351FF'], [.81, '#FCFEFE']];
export function gradientMap(luma: number): [number, number, number] {
  let c = STEPS[0][1];
  for (const [o, h] of STEPS) if (luma >= o) c = h;
  return rgb(c);
}
// layer 3: "seen through water"; the frame is scaled in by amp so the wave never samples outside it
export function warpUv([u, v]: [number, number], t: number, { amp = .02, waveLen = .08, speed = .5 } = {}): [number, number] {
  return [amp + u * (1 - 2 * amp), amp + v * (1 - 2 * amp) + Math.sin(u / waveLen + t * speed) * amp];
}
// layers 5 and 6 update a few times per second, not every frame
export const steppedTime = (t: number, ups = 6) => Math.floor(t * ups + 1e-4) / ups;
// layer 5 mask: white above a hill-shaped surface edge, a soft drip ramp, black below
export const causticEdge = (u: number) => .68 + .05 * Math.sin(6.1 * u + 1.2) + .025 * Math.sin(15.7 * u);
export function causticMask1(u: number, v: number) {
  const e = causticEdge(u);
  if (v >= e) return 1;
  return Math.pow(smoothstep(e - .12, e, v), 2);
}
// layer 6 mask: the glint, a soft ellipse near the top right; horizontal streaks break up its edge, the core stays solid
export const GLINT = { cx: 1 - 432 / 1920, cy: 1 - 240 / 1080, rx: 256 / 1920, ry: 256 / 1080 };
export function causticMask2(u: number, v: number) {
  const d = Math.hypot((u - GLINT.cx) / GLINT.rx, (v - GLINT.cy) / GLINT.ry);
  if (d >= 1) return 0;
  const streak = .6 + .4 * Math.sin(v * 90 + Math.sin(u * 7) * 3);
  return (1 - smoothstep(.55, 1, d)) * (1 + (streak - 1) * smoothstep(.2, .9, d));
}
export const COLORS = { tint: '#007FD2', c1: '#54EDEA', c2: '#96E3EF', dk0: '#000F6D', dk1: '#00077C', dk2: '#1043F5', lt: '#00FCF2' };

/** Final colour of the stack with no caustics, for a background of constant step `step` ('s0'..'s4') at height v (0 bottom, 1 top). */
export function stackColor(step: 's0' | 's1' | 's2' | 's3' | 's4', v: number): string {
  const bg = mix(rgb(STEPS[Number(step[1])][1]), rgb(COLORS.tint), .82);
  const [c, a] = v < .075
    ? [mix(rgb(COLORS.dk0), rgb(COLORS.dk1), v / .075), 1 + (.78 - 1) * (v / .075)] as const
    : [mix(rgb(COLORS.dk1), rgb(COLORS.dk2), (v - .075) / .925), .78 * (1 - (v - .075) / .925)] as const;
  let col = mix(bg, c as number[], a);
  const k = .39 * Math.max(0, Math.min(1, (v - .47) / .53));
  col = col.map((x, i) => Math.min(1, x + rgb(COLORS.lt)[i] * k));
  return '#' + col.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
