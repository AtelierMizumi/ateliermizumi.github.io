import mainPreset from '../data/presets/main.json';
import type { GlAstrolabeHandle } from './hero/gl-astrolabe';
import { createRippleSystem } from './ripples';
import { readAtelierConfig, applyConfigToDocument, isReducedMotion } from './layout-config';
import { generateConfettiPolygons, type ConfettiPolygonSpec } from './procedural-fx';

const P3R_HERO_ORIGIN = 'https://p3r-menu.minhthuan.dev';
const P3R_HERO_URL = `${P3R_HERO_ORIGIN}/?embed=hero`;

let handle: GlAstrolabeHandle | null = null;
let stopFx: (() => void) | null = null;
let currentHost: HTMLElement | null = null;
let bootPromise: Promise<void> | null = null;
let makotoBooted = false;
let makotoReady = false;
let makotoBootTimer = 0;
let waitTimer = 0;
let deferTimer = 0;
let initialBootDelayDone = false;

function shouldUseAstrolabeOnly(): boolean {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('stage') === 'astrolabe') {
    return true;
  }
  return isReducedMotion();
}

function postSceneToMakoto(preset: any) {
  if (!makotoReady || typeof document === 'undefined') return;
  const frame = document.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
  if (!frame?.contentWindow) return;
  frame.contentWindow.postMessage(
    {
      type: 'atelier:scene',
      sceneId: preset?.sceneId ?? 'main',
      characterMode: preset?.characterMode ?? 'hero',
    },
    P3R_HERO_ORIGIN,
  );
}

function postVtToMakoto(active: boolean) {
  if (!makotoReady || typeof document === 'undefined') return;
  const frame = document.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
  frame?.contentWindow?.postMessage({ type: 'atelier:vt', active }, P3R_HERO_ORIGIN);
}

function scheduleMakotoBoot(host: HTMLElement, frame: HTMLIFrameElement) {
  if (makotoBooted || frame.getAttribute('src')) return;
  clearTimeout(makotoBootTimer);
  makotoBootTimer = window.setTimeout(() => {
    makotoBootTimer = 0;
    if (shouldUseAstrolabeOnly()) return;
    if ((window as any).__vtPending || document.documentElement.hasAttribute('data-vt')) {
      scheduleMakotoBoot(host, frame);
      return;
    }
    makotoBooted = true;
    frame.src = P3R_HERO_URL;
  }, 800);
}

function syncMakotoStage(host: HTMLElement, preset: any) {
  const frame = host.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
  if (shouldUseAstrolabeOnly()) {
    clearTimeout(makotoBootTimer);
    makotoBootTimer = 0;
    if (frame) {
      frame.hidden = true;
      delete frame.dataset.ready;
    }
    delete host.dataset.makotoReady;
    handle?.setPaused?.(false);
    return;
  }

  if (!frame) return;
  frame.hidden = false;
  if (!makotoBooted && !frame.getAttribute('src')) {
    scheduleMakotoBoot(host, frame);
  }
  if (makotoReady) {
    frame.dataset.ready = '1';
    host.dataset.makotoReady = '1';
    handle?.setPaused?.(true);
    postSceneToMakoto(preset);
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

async function ensureStageBooted() {
  const host = document.querySelector<HTMLElement>('#atelier-stage-host');
  if (!host) return;
  currentHost = host;
  const preset = readActivePreset();
  syncHostSceneClass(host, preset);

  const hasActiveVt = () =>
    Boolean((window as any).__vtPending) ||
    document.documentElement.hasAttribute('data-vt') ||
    document.getAnimations().some((a) => (a.effect as any)?.pseudoElement?.includes('view-transition'));

  if (document.querySelector('.loading') || hasActiveVt()) {
    clearTimeout(waitTimer);
    waitTimer = window.setTimeout(ensureStageBooted, 80);
    return;
  }

  if (handle) {
    handle.applyPreset(preset);
    syncMakotoStage(host, preset);
    document.body.dataset.stage = 'ready';
    return;
  }

  if (bootPromise) {
    await bootPromise;
    if (hasActiveVt()) {
      clearTimeout(waitTimer);
      waitTimer = window.setTimeout(ensureStageBooted, 80);
      return;
    }
    const latest = readActivePreset();
    handle?.applyPreset(latest);
    syncMakotoStage(host, latest);
    document.body.dataset.stage = 'ready';
    return;
  }

  if (!initialBootDelayDone) {
    clearTimeout(deferTimer);
    deferTimer = window.setTimeout(() => {
      deferTimer = 0;
      initialBootDelayDone = true;
      ensureStageBooted();
    }, 950);
    return;
  }

  bootPromise = (async () => {
    const heroCanvas = host.querySelector<HTMLCanvasElement>('[data-hero]')!;
    const fxCanvas = host.querySelector<HTMLCanvasElement>('[data-fx]')!;
    const fallback = host.querySelector<HTMLElement>('.stage-fallback');
    if (!stopFx) stopFx = startConfettiFx(fxCanvas);

    const { mountGlAstrolabe } = await import('./hero/gl-astrolabe');
    const latestPreset = readActivePreset();
    syncHostSceneClass(host, latestPreset);
    handle = await mountGlAstrolabe(
      heroCanvas,
      latestPreset,
      () => false,
      (lost) => {
        if (fallback) fallback.hidden = !lost;
        if (lost) document.body.dataset.stage = 'fallback';
        else document.body.dataset.stage = 'ready';
      },
    );
    if (handle) {
      const active = readActivePreset();
      handle.applyPreset(active);
      syncMakotoStage(host, active);
      document.body.dataset.stage = 'ready';
      window.dispatchEvent(new CustomEvent('hero:ready', { detail: { sceneId: active.sceneId } }));
    }
  })().catch((err) => {
    bootPromise = null;
    console.error('[stage-host] boot failed:', err);
  });

  await bootPromise;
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
      const detail = (e as CustomEvent<{ active?: boolean; playing?: boolean; energy?: number; bass?: number; propVisible?: boolean }>).detail;
      if (!detail) return;
      handle?.setMusicInteraction?.({
        active: !!detail.active,
        playing: !!detail.playing,
        energy: detail.energy ?? 0,
        bass: detail.bass ?? 0,
        propVisible: detail.propVisible ?? true,
      });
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
    addEventListener('message', (ev: MessageEvent<unknown>) => {
      if (ev.origin !== P3R_HERO_ORIGIN || !ev.data || typeof ev.data !== 'object') return;
      const msg = ev.data as { type?: unknown };
      if (msg.type === 'p3r-hero:ready') {
        makotoReady = true;
        if (currentHost) {
          syncMakotoStage(currentHost, readActivePreset());
        }
      }
    });
  }

  document.addEventListener('astro:before-preparation', () => {
    postVtToMakoto(true);
    if (!handle && !bootPromise && deferTimer) {
      clearTimeout(deferTimer);
      deferTimer = 0;
    }
  });
  document.addEventListener('astro:page-load', () => {
    postVtToMakoto(false);
    applyConfigToDocument(readAtelierConfig());
    updateFocusAndHost();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => updateFocusAndHost(), { once: true });
  } else {
    queueMicrotask(() => updateFocusAndHost());
  }
}
