// Calibrated 2-layer screen transitions:
//   going deeper -> 240ms window: primary 72-vertex organic water blob (200ms CurveUp1) + 33ms staggered cyan splash layer (183ms CurveDown1)
//   going back   -> 340ms window: two round droplets staggered 33ms
import { BEZIER_MAP, evaluateCurve } from './easing';
import { getSharedAudio } from './procedural-fx';
import { isReducedMotion } from './layout-config';

export type TransitionState = 'IDLE' | 'ENTERING' | 'SETTLED' | 'RETURNING';

export function routeDepth(pathname: string): number {
  const clean = pathname.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
  if (clean === '/') return 0;
  if (
    clean.startsWith('/posts/') ||
    clean.startsWith('/tags/') ||
    clean.startsWith('/categories/')
  ) {
    return 2;
  }
  return 1;
}

export function isBackNavigation(fromPath: string, toPath: string): boolean {
  return routeDepth(toPath) < routeDepth(fromPath);
}

const reduce = () => isReducedMotion();
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const BLOB_MS = 240, DROP_MS = 340;
const BLOT_A_MS = 200, BLOT_B_DELAY = 33, BLOT_B_MS = 183, DROP_STAGGER_MS = 33;

let transitionState: TransitionState = 'IDLE';
export function getTransitionState(): TransitionState {
  return transitionState;
}

/** Water blob outline as a polygon: a circle with low harmonics (same point count per keyframe for smooth interpolation). */
export function blobPolygon(cx: number, cy: number, R: number, t: number, N = 72): string {
  const pts: string[] = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * 2 * Math.PI;
    const r = R * (1 + 0.075 * Math.sin(2 * th + 1.1 + t * 4.2) + 0.055 * Math.sin(3 * th + 2.3 - t * 5.1) + 0.03 * Math.sin(5 * th + 0.4 + t * 6.3));
    pts.push(`${(cx + r * Math.cos(th) * 1.04).toFixed(1)}px ${(cy + r * Math.sin(th) * 0.96).toFixed(1)}px`);
  }
  return `polygon(${pts.join(',')})`;
}

export const HEAD = [0.22, 0.24] as const;
export const droplets = (w: number, h: number) => {
  const far = (x: number, y: number) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  const a = { x: 0.24 * w, y: 0.80 * h }, b = { x: 0.74 * w, y: 0.22 * h };
  return { a: { ...a, R: far(a.x, a.y) * 1.08 }, b: { ...b, R: far(b.x, b.y) * 1.22 } };
};

const readSlow = () => {
  try {
    const q = new URLSearchParams(location.search).get('slow');
    if (q) sessionStorage.setItem('vtSlow', q);
  } catch { /* storage blocked */ }
};
const rate = () => {
  try {
    const v = parseFloat(sessionStorage.getItem('vtSlow') || '1');
    return v > 0 && v <= 1 ? v : 1;
  } catch {
    return 1;
  }
};

const live: Animation[] = [];
const keep = (a: Animation) => {
  live.push(a);
  const r = rate();
  if (r !== 1) a.updatePlaybackRate(r);
  return a;
};

let overlayEl: HTMLElement | null = null;
function removeCyanOverlay() {
  if (overlayEl) {
    overlayEl.remove();
    overlayEl = null;
  }
}

export const cancelAll = () => {
  live.splice(0).forEach((a) => a.cancel());
  removeCyanOverlay();
  if (typeof document !== 'undefined') {
    document.getAnimations().forEach((a) => {
      if ((a.effect as any)?.pseudoElement?.includes('view-transition-new')) a.cancel();
    });
  }
};

function spawnCyanSplashOverlay(cx: number, cy: number, Rmax: number) {
  removeCyanOverlay();
  const el = document.createElement('div');
  el.className = 'vt-blot-overlay';
  el.setAttribute('aria-hidden', 'true');
  document.documentElement.appendChild(el);
  overlayEl = el;
  const N = 12;
  const frames = Array.from({ length: N + 1 }, (_, k) => {
    const u = evaluateCurve('curveDown1', k / N);
    return {
      clipPath: blobPolygon(cx, cy, lerp(8, Rmax * 1.08, u), k / N),
      opacity: k < N ? String(0.45 * (1 - (k / N) * 0.85)) : '0',
      offset: k / N,
    };
  });
  const anim = keep(el.animate(frames, { duration: BLOT_B_MS, delay: BLOT_B_DELAY, easing: BEZIER_MAP.curveDown1, fill: 'both' }));
  anim.finished.then(removeCyanOverlay).catch(removeCyanOverlay);
}

function forward(vt: ViewTransition) {
  const w = innerWidth, h = innerHeight, cx = HEAD[0] * w, cy = HEAD[1] * h;
  const Rmax = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.3, N = 24;
  const frames = Array.from({ length: N + 1 }, (_, k) => ({
    clipPath: blobPolygon(cx, cy, lerp(6, Rmax, evaluateCurve('curveUp1', k / N)), k / N),
    offset: k / N,
  }));
  vt.ready.then(() => {
    keep(document.documentElement.animate(frames, { duration: BLOT_A_MS, easing: 'linear', fill: 'both', pseudoElement: '::view-transition-new(root)' }));
    spawnCyanSplashOverlay(cx, cy, Rmax);
  }).catch(() => {});
}

function back(vt: ViewTransition) {
  const w = innerWidth, h = innerHeight, d = droplets(w, h), N = 24;
  pendingVars = { '--x1': `${d.a.x}px`, '--y1': `${d.a.y}px`, '--x2': `${d.b.x}px`, '--y2': `${d.b.y}px` };
  const kf = (name: string, R: number) => Array.from({ length: N + 1 }, (_, k) => ({
    [name]: `${lerp(0, R, evaluateCurve('easeInOut', k / N)).toFixed(1)}px`,
    offset: k / N,
  }));
  vt.ready.then(() => {
    const o = { easing: 'linear', fill: 'both' as const, pseudoElement: '::view-transition-new(root)' };
    keep(document.documentElement.animate(kf('--d2', d.b.R), { ...o, duration: DROP_MS - DROP_STAGGER_MS }));
    keep(document.documentElement.animate(kf('--d1', d.a.R), { ...o, duration: DROP_MS - DROP_STAGGER_MS, delay: DROP_STAGGER_MS }));
  }).catch(() => {});
}

let dir: 'forward' | 'back' | null = null;
let pendingVars: Record<string, string> = {};

function applyVtAttributes() {
  if (!dir) return;
  document.documentElement.setAttribute('data-vt', dir);
  for (const [k, v] of Object.entries(pendingVars)) {
    document.documentElement.style.setProperty(k, v);
  }
}

if (typeof document !== 'undefined') {
  readSlow();
  document.addEventListener('astro:page-load', () => {
    readSlow();
    if (transitionState !== 'ENTERING' && transitionState !== 'RETURNING') {
      transitionState = location.pathname === '/' ? 'IDLE' : 'SETTLED';
    }
  });
  document.addEventListener('astro:before-preparation', () => {
    (window as any).__vtPending = true;
    cancelAll();
  });
  document.addEventListener('astro:before-swap', (e: any) => {
    cancelAll();
    const fromPath = new URL(e.from).pathname;
    const toPath = new URL(e.to).pathname;
    const isBack = isBackNavigation(fromPath, toPath);
    if (isBack) getSharedAudio().play('back');
    if (reduce()) {
      dir = null;
      (window as any).__vtPending = false;
      transitionState = isBack ? 'IDLE' : 'SETTLED';
      queueMicrotask(() => window.dispatchEvent(new CustomEvent('atelier:transition-end')));
      return;
    }
    pendingVars = {};
    dir = isBack ? 'back' : 'forward';
    transitionState = isBack ? 'RETURNING' : 'ENTERING';
    if (dir === 'forward') forward(e.viewTransition);
    else back(e.viewTransition);
    applyVtAttributes();
    e.viewTransition.finished.finally(() => {
      cancelAll();
      window.dispatchEvent(new CustomEvent('atelier:transition-end'));
      dir = null;
      (window as any).__vtPending = false;
      document.documentElement.removeAttribute('data-vt');
      ['--x1', '--y1', '--x2', '--y2'].forEach((p) => document.documentElement.style.removeProperty(p));
      transitionState = location.pathname === '/' ? 'IDLE' : 'SETTLED';
    });
  });
  document.addEventListener('astro:after-swap', () => {
    applyVtAttributes();
  });
}
