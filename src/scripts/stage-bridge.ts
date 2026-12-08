import { getModelSpec } from './hero/models.js';
import { mountGlVrm } from './hero/gl-vrm';
import { parsePreset } from './hero/studio/preset-codec.js';

export interface StageHandle {
  destroy(): void;
}

function startConfettiFx(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#16CFFB', '#7DF6FF', '#FF7AD0', '#F7FBFF'];
  type Shard = { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; c: string; sides: number };
  let shards: Shard[] = [];
  let raf = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.max(2, Math.round(rect.width * dpr));
    canvas.height = Math.max(2, Math.round(rect.height * dpr));
    if (shards.length === 0) {
      shards = Array.from({ length: 28 }, (_, i) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.35) * 0.45,
        vy: -(0.35 + Math.random() * 0.75),
        r: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.025,
        s: (4 + (i % 5) * 2.2) * dpr,
        c: COLORS[i % COLORS.length],
        sides: i % 3 === 0 ? 3 : 4,
      }));
    }
  };
  resize();
  addEventListener('resize', resize);

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of shards) {
      if (!reduce) {
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (p.y < -p.s * 2) { p.y = h + p.s * 2; p.x = Math.random() * w; }
        if (p.x < -p.s * 2) p.x = w + p.s * 2;
        if (p.x > w + p.s * 2) p.x = -p.s * 2;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      if (p.sides === 3) {
        ctx.moveTo(0, -p.s);
        ctx.lineTo(p.s * 0.85, p.s * 0.7);
        ctx.lineTo(-p.s * 0.65, p.s * 0.5);
      } else {
        ctx.moveTo(-p.s * 0.7, -p.s * 0.45);
        ctx.lineTo(p.s * 0.9, -p.s * 0.25);
        ctx.lineTo(p.s * 0.55, p.s * 0.6);
        ctx.lineTo(-p.s * 0.85, p.s * 0.35);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (!reduce) raf = requestAnimationFrame(draw);
  };
  draw();

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
  };
}

function getHeroCanvas(hostEl: HTMLElement): HTMLCanvasElement {
  return hostEl.querySelector<HTMLCanvasElement>('[data-hero]') ?? (() => {
    const c = document.createElement('canvas');
    c.dataset.hero = '';
    c.className = 'stage__hero';
    hostEl.appendChild(c);
    return c;
  })();
}

function getFxCanvas(hostEl: HTMLElement): HTMLCanvasElement {
  return hostEl.querySelector<HTMLCanvasElement>('[data-fx]') ?? (() => {
    const c = document.createElement('canvas');
    c.dataset.fx = '';
    c.className = 'stage__fx';
    hostEl.appendChild(c);
    return c;
  })();
}

function markReady(sceneId: string) {
  document.body.dataset.stage = 'ready';
  window.dispatchEvent(new CustomEvent('hero:ready', { detail: { sceneId } }));
}

export async function mountMainStage(
  hostEl: HTMLElement,
  rawPreset: unknown,
  opts: { modelKey?: string; isCancelled?: () => boolean } = {}
): Promise<StageHandle> {
  const parsed = parsePreset(rawPreset);
  if (!parsed.ok) {
    throw new Error(`Invalid ScenePresetV2: ${parsed.error}`);
  }
  const preset = parsed.value;
  const heroCanvas = getHeroCanvas(hostEl);
  const fxCanvas = getFxCanvas(hostEl);
  const stopFx = startConfettiFx(fxCanvas);

  const spec = getModelSpec(opts.modelKey ?? 'sample');
  let vrmHandle: { destroy(): void } | null = null;
  try {
    vrmHandle = await mountGlVrm(heroCanvas, spec.url, spec.sdf, preset, opts.isCancelled);
  } catch (err) {
    stopFx();
    console.error('[stage-bridge] mountGlVrm failed:', err);
    throw err;
  }

  if (opts.isCancelled?.() || !vrmHandle) {
    stopFx();
    vrmHandle?.destroy();
    return { destroy() {} };
  }

  markReady(preset.sceneId);

  if (new URLSearchParams(location.search).has('studio')) {
    import('./hero/studio-entry').then(({ mountStudioOverlay }) => {
      mountStudioOverlay(hostEl, { preset });
    }).catch(() => {});
  }

  return {
    destroy() {
      stopFx();
      vrmHandle?.destroy();
    },
  };
}
