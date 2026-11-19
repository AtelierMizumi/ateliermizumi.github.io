// E5: screen transitions. The NEW page is already rendered inside the view-transition snapshot; we only choose how much of it to show.
//   going deeper  -> a viscous water blob (not a circle) grows from the character's head and reveals the new page inside it
//   going back    -> two round droplets (smaller lower-left, bigger upper-right) reveal the new (parent) page inside them
// Both use velocity ease-in-out, baked into the keyframes (a per-segment easing would restart the curve every keyframe).
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const inOut = (u: number) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const BLOB_MS = 520, DROP_MS = 560;

/** Water blob outline as a polygon: a circle with a few low harmonics (never a perfect circle). Same point count in every keyframe so it interpolates. */
export function blobPolygon(cx: number, cy: number, R: number, t: number, N = 72): string {
  const pts: string[] = [];
  for (let i = 0; i < N; i++) {
    const th = i / N * 2 * Math.PI;
    const r = R * (1 + .075 * Math.sin(2 * th + 1.1 + t * 4.2) + .055 * Math.sin(3 * th + 2.3 - t * 5.1) + .03 * Math.sin(5 * th + .4 + t * 6.3));
    pts.push(`${(cx + r * Math.cos(th) * 1.04).toFixed(1)}px ${(cy + r * Math.sin(th) * .96).toFixed(1)}px`);
  }
  return `polygon(${pts.join(',')})`;
}
/** Where the blob starts (the character's head, left of centre) and the droplet centres/radii, as fractions of the viewport. */
export const HEAD = [.22, .24] as const;
export const droplets = (w: number, h: number) => {
  const far = (x: number, y: number) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  const a = { x: .24 * w, y: .80 * h }, b = { x: .74 * w, y: .22 * h };
  return { a: { ...a, R: far(a.x, a.y) * 1.08 }, b: { ...b, R: far(b.x, b.y) * 1.22 } };   // upper-right ends larger
};

/** Demo aid: open the home with ?slow=0.25 to play every transition at a quarter speed (remembered for the session). */
const readSlow = () => { try { const q = new URLSearchParams(location.search).get('slow'); if (q) sessionStorage.setItem('vtSlow', q); } catch { /* storage may be blocked */ } };
readSlow(); document.addEventListener('astro:page-load', readSlow);        // read early: by the time the animation exists the URL is already the destination's
const rate = () => { try { const v = parseFloat(sessionStorage.getItem('vtSlow') || '1'); return v > 0 && v <= 1 ? v : 1; } catch { return 1; } };
const live: Animation[] = [];
const keep = (a: Animation) => { live.push(a); const r = rate(); if (r !== 1) a.updatePlaybackRate(r); return a; };
/** `fill: both` keeps an animation alive after the pseudo-element is gone and it would then clip the NEXT transition: always cancel. */
export const cancelAll = () => { live.splice(0).forEach((a) => a.cancel()); document.getAnimations().forEach((a) => { if ((a.effect as any)?.pseudoElement?.includes('view-transition-new')) a.cancel(); }); };

function forward(vt: ViewTransition) {
  const w = innerWidth, h = innerHeight, cx = HEAD[0] * w, cy = HEAD[1] * h;
  const Rmax = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.3, N = 28;
  const frames = Array.from({ length: N + 1 }, (_, k) => ({ clipPath: blobPolygon(cx, cy, lerp(6, Rmax, inOut(k / N)), k / N), offset: k / N }));
  vt.ready.then(() => keep(document.documentElement.animate(frames, { duration: BLOB_MS, easing: 'linear', fill: 'both', pseudoElement: '::view-transition-new(root)' }))).catch(() => {});
}

function back(vt: ViewTransition) {
  const w = innerWidth, h = innerHeight, d = droplets(w, h), N = 24;
  pendingVars = { '--x1': `${d.a.x}px`, '--y1': `${d.a.y}px`, '--x2': `${d.b.x}px`, '--y2': `${d.b.y}px` };   // applied after the swap: Astro rewrites <html style> while swapping
  const kf = (name: string, R: number) => Array.from({ length: N + 1 }, (_, k) => ({ [name]: `${(lerp(0, R, inOut(k / N))).toFixed(1)}px`, offset: k / N }));
  vt.ready.then(() => {
    const o = { easing: 'linear', fill: 'both' as const, pseudoElement: '::view-transition-new(root)' };
    keep(document.documentElement.animate(kf('--d2', d.b.R), { ...o, duration: DROP_MS - 30 }));                 // the bigger droplet starts first
    keep(document.documentElement.animate(kf('--d1', d.a.R), { ...o, duration: DROP_MS - 30, delay: 30 }));
  }).catch(() => {});
}

let dir: 'forward' | 'back' | null = null;
let pendingVars: Record<string, string> = {};
document.addEventListener('astro:before-swap', (e: any) => {
  cancelAll();
  if (reduce()) { dir = null; return; }
  pendingVars = {};
  dir = new URL(e.to).pathname === '/' && new URL(e.from).pathname !== '/' ? 'back' : 'forward';
  if (dir === 'forward') forward(e.viewTransition); else back(e.viewTransition);
  e.viewTransition.finished.finally(() => { cancelAll(); document.documentElement.removeAttribute('data-vt'); ['--x1', '--y1', '--x2', '--y2'].forEach((p) => document.documentElement.style.removeProperty(p)); });
});
// Astro rewrites the root attributes during the swap, so the flag is set after it
document.addEventListener('astro:after-swap', () => {
  if (!dir) return;
  document.documentElement.setAttribute('data-vt', dir);
  for (const [k, v] of Object.entries(pendingVars)) document.documentElement.style.setProperty(k, v);
});
