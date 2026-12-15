// Calibrated 2-layer screen transitions:
//   going deeper -> 250ms window: primary 72-vertex organic water blob (250ms CurveUp1) + top-layer cyan splash canvas
//   going back   -> 250ms window: two opposite-corner bubbles (Top-Right faster + Bottom-Left 15ms delayed)
import { evaluateCurve } from './easing';
import { getSharedAudio } from './procedural-fx';
import { readAtelierConfig } from './layout-config';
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
export const BLOB_MS = 250, DROP_MS = 250;
const RETURN_BL_DELAY_MS = 4;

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

let rafId: number | null = null;

function postVtToMakoto(active: boolean) {
  if (typeof document === 'undefined') return;
  const frame = document.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
  frame?.contentWindow?.postMessage({ type: 'atelier:vt', active }, '*');
}

function stopRaf() {
  if (rafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId);
  }
  rafId = null;
}

let returnMaskStyle: HTMLStyleElement | null = null;

function removeReturnMaskStyle() {
  if (returnMaskStyle) {
    returnMaskStyle.remove();
    returnMaskStyle = null;
  }
  if (typeof document !== 'undefined') {
    document.getElementById('vt-return-mask')?.remove();
  }
}

function ensureReturnMaskStyle(): HTMLStyleElement | null {
  if (typeof document === 'undefined') return null;
  if (returnMaskStyle && returnMaskStyle.isConnected) return returnMaskStyle;
  document.getElementById('vt-return-mask')?.remove();
  const el = document.createElement('style');
  el.id = 'vt-return-mask';
  document.head.appendChild(el);
  returnMaskStyle = el;
  return el;
}

export const cancelAll = () => {
  live.splice(0).forEach((a) => a.cancel());
  stopRaf();
  removeReturnMaskStyle();
  if (typeof document !== 'undefined') {
    document.getAnimations().forEach((a) => {
      if ((a.effect as any)?.pseudoElement?.includes('view-transition-new')) a.cancel();
    });
  }
};

function forward(vt: ViewTransition) {
  const w = innerWidth, h = innerHeight, cx = HEAD[0] * w, cy = HEAD[1] * h;
  const Rmax = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.32;
  vt.ready.then(() => {
    const keyframes: Keyframe[] = Array.from({ length: 10 }, (_, idx) => {
      const u = idx / 9;
      const wipeEase = 1 - Math.pow(1 - u, 1.35);
      const R = lerp(w * 0.13, Rmax, wipeEase);
      return { clipPath: blobPolygon(cx, cy, R, u, 20) };
    });
    keep(
      document.documentElement.animate(keyframes, {
        duration: BLOB_MS,
        easing: 'linear',
        fill: 'both',
        pseudoElement: '::view-transition-new(root)',
      }),
    );
  }).catch(() => {});
}

function back(vt: ViewTransition) {
  const w = innerWidth, h = innerHeight;
  const xTR = 0.74 * w, yTR = 0.14 * h;
  const xBL = 0.24 * w, yBL = 0.86 * h;
  const startTR = w * 0.10, endTR = Math.hypot(xTR, h - yTR) * 1.15;
  const startBL = w * 0.055, endBL = Math.hypot(w - xBL, yBL) * 1.12;
  pendingVars = {};

  vt.ready.then(() => {
    const styleEl = ensureReturnMaskStyle();
    const t0 = performance.now();
    const paint = (elapsedRaw: number) => {
      const elapsed = Math.max(0, elapsedRaw);
      const uTR = Math.pow(Math.min(1, elapsed / DROP_MS), 1.25);
      const rTR = lerp(startTR, endTR, uTR);
      const uBL = elapsed <= RETURN_BL_DELAY_MS
        ? 0
        : Math.pow(Math.min(1, (elapsed - RETURN_BL_DELAY_MS) / (DROP_MS - RETURN_BL_DELAY_MS)), 1.65);
      const rBL = uBL === 0 ? 0 : lerp(startBL, endBL, uBL);

      if (styleEl) {
        if (elapsed >= DROP_MS) {
          styleEl.textContent = `html[data-vt="back"]::view-transition-new(root){-webkit-mask-image:none;mask-image:none;}`;
        } else {
          const gTR = `radial-gradient(circle at ${xTR.toFixed(1)}px ${yTR.toFixed(1)}px, #000 ${rTR.toFixed(1)}px, transparent ${(rTR + 6).toFixed(1)}px)`;
          const grads = rBL > 0
            ? `${gTR}, radial-gradient(circle at ${xBL.toFixed(1)}px ${yBL.toFixed(1)}px, #000 ${rBL.toFixed(1)}px, transparent ${(rBL + 6).toFixed(1)}px)`
            : gTR;
          styleEl.textContent = `html[data-vt="back"]::view-transition-new(root){-webkit-mask-image:${grads};mask-image:${grads};}`;
        }
      }
    };

    paint(0);
    const step = (now: number) => {
      const elapsed = (now - t0) * rate();
      paint(elapsed);
      if (elapsed < DROP_MS) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    };
    rafId = requestAnimationFrame(step);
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
    if (isBack) {
      const cfg = readAtelierConfig();
      const sfx = getSharedAudio();
      sfx.setMuted(!cfg.sfxEnabled);
      sfx.setVolume(cfg.sfxVolume);
      if (cfg.sfxEnabled) sfx.play('back');
    }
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
    postVtToMakoto(true);
    if (dir === 'forward') forward(e.viewTransition);
    else back(e.viewTransition);
    applyVtAttributes();
    e.viewTransition.finished.finally(() => {
      cancelAll();
      postVtToMakoto(false);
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
