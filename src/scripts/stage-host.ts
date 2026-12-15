import { createReplayGate } from '../lib/replay-gate';
import mainPreset from '../data/presets/main.json';
import { createRippleSystem } from './ripples';
import { readAtelierConfig, applyConfigToDocument, isReducedMotion } from './layout-config';
import { generateConfettiPolygons, type ConfettiPolygonSpec } from './procedural-fx';
import { clampTarotIndex } from '../lib/tarot';

const P3R_HERO_ORIGIN = 'https://p3r-menu.minhthuan.dev';
const P3R_HERO_URL = `${P3R_HERO_ORIGIN}/?embed=hero`;

let stopFx: (() => void) | null = null;
let currentHost: HTMLElement | null = null;
let stageBooted = false;
let makotoBooted = false;
let makotoReady = false;
let userStagePaused = false;
let waitTimer = 0;

try {
  userStagePaused = localStorage.getItem('water-paused') === '1';
} catch {
  /* ignore storage errors */
}

/** Reduced motion keeps the Makoto iframe off; the water backdrop stays. */
function shouldSkipMakoto(): boolean {
  return isReducedMotion();
}

function resolveObjectPosition(sceneId: string): string {
  if (typeof window !== 'undefined' && window.innerWidth <= 760) {
    if (sceneId === 'music' || sceneId === 'config') return 'left bottom';
    return 'center bottom';
  }
  return 'center bottom';
}

function postToMakoto(message: Record<string, unknown>) {
  if (!makotoReady || typeof document === 'undefined') return;
  const frame = document.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
  frame?.contentWindow?.postMessage(message, P3R_HERO_ORIGIN);
}

// Moving the submenu cursor swaps the card face on the live embed (no scene reset).
if (typeof window !== 'undefined') {
  window.addEventListener('atelier:submenu-select', (ev) => {
    if (!presetWantsTarot(readActivePreset())) return;
    const index = clampTarotIndex((ev as CustomEvent<{ index?: unknown }>).detail?.index);
    postToMakoto({ type: 'atelier:tarot', index });
  });
}

const rootReplay = createReplayGate(() => postToMakoto({ type: 'atelier:control', replayStart: true }));

/** Presets that list the tarot prop show the Pp2001 card; the card follows the submenu cursor row. */
function presetWantsTarot(preset: any): boolean {
  return Array.isArray(preset?.props?.active) && preset.props.active.includes('tarot-card');
}

function currentTarotIndex(): number {
  const root = document.querySelector<HTMLElement>('[data-submenu]');
  return clampTarotIndex(root?.dataset.subIndex === undefined ? 0 : Number(root.dataset.subIndex));
}

function postSceneToMakoto(preset: any) {
  const sceneId = preset?.sceneId ?? 'main';
  postToMakoto({
    type: 'atelier:scene',
    sceneId,
    characterMode: preset?.characterMode ?? 'hero',
    framing: preset?.framing ?? null,
    ...(presetWantsTarot(preset) ? { tarotIndex: currentTarotIndex() } : {}),
  });
  postToMakoto({
    type: 'atelier:control',
    objectPosition: resolveObjectPosition(sceneId),
  });
}

function syncMakotoControl(preset: any) {
  const cfg = readAtelierConfig();
  const paused = userStagePaused || (typeof document !== 'undefined' && document.hidden);
  postToMakoto({
    type: 'atelier:control',
    paused,
    quality: cfg.waterQuality,
    accessories: true,
    objectPosition: resolveObjectPosition(preset?.sceneId ?? 'main'),
  });
}

let makotoBootTimer = 0;

function bootMakotoImmediately(frame: HTMLIFrameElement) {
  if (makotoBooted || frame.getAttribute('src') || makotoBootTimer) return;
  if (shouldSkipMakoto()) return;
  const assign = () => {
    makotoBootTimer = 0;
    if (makotoBooted || frame.getAttribute('src') || shouldSkipMakoto()) return;
    makotoBooted = true;
    frame.hidden = false;
    frame.src = P3R_HERO_URL;
  };
  // Attach after document load fires (or immediately once already loaded) so iframe never delays initial load metrics.
  if (typeof document !== 'undefined' && document.readyState !== 'complete') {
    window.addEventListener('load', () => {
      makotoBootTimer = window.setTimeout(assign, 0);
    }, { once: true });
  } else {
    makotoBootTimer = window.setTimeout(assign, 0);
  }
}

function syncMakotoStage(host: HTMLElement, preset: any) {
  const frame = host.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
  if (shouldSkipMakoto()) {
    if (frame) {
      frame.hidden = true;
      delete frame.dataset.ready;
    }
    delete host.dataset.makotoReady;
    delete document.documentElement.dataset.makotoActive;
    return;
  }

  if (!frame) return;
  frame.hidden = false;
  bootMakotoImmediately(frame);
  if (makotoReady) {
    frame.dataset.ready = '1';
    host.dataset.makotoReady = '1';
    document.documentElement.dataset.makotoActive = '1';
    postSceneToMakoto(preset);
    syncMakotoControl(preset);
  }
}

function readRawActivePreset(): any {
  const el = document.querySelector<HTMLScriptElement>('script[data-stage-preset-json]');
  if (el?.textContent) {
    try {
      return JSON.parse(el.textContent);
    } catch {
      /* fallback to mainPreset */
    }
  }
  return mainPreset;
}

function readActivePreset(): any {
  return readRawActivePreset() ?? mainPreset;
}

function startConfettiFx(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const mql = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = isReducedMotion(undefined, mql.matches);
  const specs: ConfettiPolygonSpec[] = generateConfettiPolygons(777, 28);
  const state = specs.map((s) => ({ ...s, x: 0, y: 0, initialized: false }));
  let raf = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.max(2, Math.round(rect.width * dpr));
    canvas.height = Math.max(2, Math.round(rect.height * dpr));
    for (const p of state) {
      if (!p.initialized) {
        p.x = p.xFrac * canvas.width;
        p.y = p.yFrac * canvas.height;
        p.initialized = true;
      }
    }
  };
  resize();
  addEventListener('resize', resize);

  const ripples = createRippleSystem();
  let lastNow = performance.now();
  const onRipple = (e: Event) => {
    if (reduce) return;
    const d = (e as CustomEvent<{ x?: number; y?: number; color?: string }>).detail;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ripples.spawn(d?.x ?? w * 0.5, d?.y ?? h * 0.5, { color: d?.color });
    if (!raf) raf = requestAnimationFrame(draw);
  };
  addEventListener('atelier:ripple', onRipple);

  const draw = (now = performance.now()) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (!document.documentElement.hasAttribute('data-vt')) {
      ctx.globalCompositeOperation = 'lighter';
      for (const p of state) {
        if (!reduce) {
          p.x += p.vxFrac * w;
          p.y += p.vyFrac * h;
          p.rot += p.vRot;
          if (p.y < -p.sizePx * 3) { p.y = h + p.sizePx * 3; p.x = p.xFrac * w; }
          if (p.x < -p.sizePx * 3) p.x = w + p.sizePx * 3;
          if (p.x > w + p.sizePx * 3) p.x = -p.sizePx * 3;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        p.vertices.forEach(([vx, vy], idx) => {
          if (idx === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        });
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (!reduce) {
        const rings = ripples.step(dt);
        ctx.globalCompositeOperation = 'source-over';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (const ring of rings) {
          ctx.save();
          ctx.strokeStyle = ring.color;
          ctx.globalAlpha = ring.alpha;
          ctx.lineWidth = ring.lineWidth;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    if (!reduce) raf = requestAnimationFrame(draw);
    else raf = 0;
  };
  draw();

  const onReduce = () => {
    reduce = isReducedMotion(undefined, mql.matches);
    if (reduce) {
      cancelAnimationFrame(raf);
      raf = 0;
      draw();
    } else if (!raf) {
      lastNow = performance.now();
      raf = requestAnimationFrame(draw);
    }
  };
  mql.addEventListener?.('change', onReduce);
  addEventListener('atelier:config-change', onReduce);

  return () => {
    cancelAnimationFrame(raf);
    mql.removeEventListener?.('change', onReduce);
    removeEventListener('atelier:config-change', onReduce);
    removeEventListener('resize', resize);
    removeEventListener('atelier:ripple', onRipple);
  };
}

function syncHostSceneClass(host: HTMLElement, preset: any) {
  const mode = preset?.characterMode ?? 'hero';
  const sceneId = preset?.sceneId ?? 'main';
  host.dataset.sceneMode = mode;
  host.dataset.sceneId = sceneId;
  host.style.zIndex = '';
}

function ensureStageBooted() {
  const host = document.querySelector<HTMLElement>('#atelier-stage-host');
  if (!host) return;
  currentHost = host;
  const preset = readActivePreset();
  syncHostSceneClass(host, preset);

  // Boot the real P3R Makoto iframe immediately so it is ready behind the loading veil.
  syncMakotoStage(host, preset);

  const hasActiveVt = () =>
    Boolean((window as any).__vtPending) ||
    document.documentElement.hasAttribute('data-vt') ||
    document.getAnimations().some((a) => (a.effect as any)?.pseudoElement?.includes('view-transition'));

  if (document.querySelector('.loading') || hasActiveVt()) {
    clearTimeout(waitTimer);
    waitTimer = window.setTimeout(ensureStageBooted, 80);
    return;
  }

  if (!stageBooted) {
    stageBooted = true;
    const fxCanvas = host.querySelector<HTMLCanvasElement>('[data-fx]');
    if (fxCanvas && !stopFx) stopFx = startConfettiFx(fxCanvas);
    window.dispatchEvent(new CustomEvent('hero:ready', { detail: { sceneId: preset.sceneId } }));
  }
  document.body.dataset.stage = 'ready';
}

function updateFocusAndHost() {
  const h1 = document.querySelector<HTMLElement>('.scene__slab, [data-scene] h2');
  if (h1 && !h1.hasAttribute('tabindex')) {
    h1.setAttribute('tabindex', '-1');
  }
  if (location.pathname !== '/' && h1) {
    h1.focus({ preventScroll: true });
  }
  ensureStageBooted();
}

if (typeof document !== 'undefined') {
  applyConfigToDocument(readAtelierConfig());
  if (!(window as any).__atelierHostListenersBound) {
    (window as any).__atelierHostListenersBound = true;
    addEventListener('atelier:music-state', (e: Event) => {
      const detail = (e as CustomEvent<{ bass?: number }>).detail;
      if (!detail) return;
      (window as any).__water?.setBeatEnergy?.(detail.bass ?? 0);
    });
    addEventListener('atelier:config-change', (e: Event) => {
      const cfg = (e as CustomEvent).detail ?? readAtelierConfig();
      applyConfigToDocument(cfg);
      (window as any).__water?.setQuality?.(cfg.waterQuality ?? 'high');
      if (currentHost) {
        syncMakotoStage(currentHost, readActivePreset());
      }
    });
    addEventListener('atelier:stage-pause', (e: Event) => {
      const detail = (e as CustomEvent<{ paused?: boolean }>).detail;
      if (typeof detail?.paused === 'boolean') {
        userStagePaused = detail.paused;
        syncMakotoControl(readActivePreset());
      }
    });
    addEventListener('atelier:stage-replay', () => rootReplay.request());
    // Back on the root menu: replay the wave once the water-drop reveal has finished, so it is actually seen.
    addEventListener('atelier:transition-end', () => {
      if (location.pathname === '/') rootReplay.request();
    });
    document.addEventListener('visibilitychange', () => {
      syncMakotoControl(readActivePreset());
    });
    addEventListener('resize', () => {
      if (makotoReady) syncMakotoControl(readActivePreset());
    });
    addEventListener('message', (ev: MessageEvent<unknown>) => {
      if (ev.origin !== P3R_HERO_ORIGIN || !ev.data || typeof ev.data !== 'object') return;
      const msg = ev.data as { type?: unknown; sceneId?: unknown; anim?: unknown };
      if (msg.type === 'p3r-hero:ready') {
        makotoReady = true;
        rootReplay.markReady();
        if (currentHost) {
          syncMakotoStage(currentHost, readActivePreset());
        }
        window.dispatchEvent(new CustomEvent('atelier:makoto-ready'));
      } else if (msg.type === 'p3r-hero:scene-applied' && currentHost) {
        if (typeof msg.sceneId === 'string') currentHost.dataset.makotoScene = msg.sceneId;
        if (typeof msg.anim === 'string') currentHost.dataset.makotoAnim = msg.anim;
      }
    });
  }

  document.addEventListener('astro:after-swap', () => {
    const preset = readActivePreset();
    if (currentHost) {
      syncHostSceneClass(currentHost, preset);
      if (makotoReady && !shouldSkipMakoto()) {
        document.documentElement.dataset.makotoActive = '1';
        postSceneToMakoto(preset);
      }
    }
  });
  document.addEventListener('astro:page-load', () => {
    applyConfigToDocument(readAtelierConfig());
    updateFocusAndHost();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => updateFocusAndHost(), { once: true });
  } else {
    queueMicrotask(() => updateFocusAndHost());
  }
}
