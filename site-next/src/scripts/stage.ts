// E4: the stage reacts to menu:select. One scene recipe (data/scenes.ts) sets the water palette, giant background word,
// drifting props (own-drawn shapes) and the character slot (a placeholder frame until the author's model plugs in).
import { SCENES, type Scene } from '../data/scenes';

declare global { interface Window { __stage?: { scene: Scene; destroy(): void } } }

function drawShape(c: CanvasRenderingContext2D, s: Scene['particles']['shape'], r: number) {
  c.beginPath();
  switch (s) {
    case 'page': c.rect(-r * .7, -r, r * 1.4, r * 2); c.moveTo(-r * .4, -r * .4); c.lineTo(r * .4, -r * .4); c.moveTo(-r * .4, 0); c.lineTo(r * .4, 0); c.moveTo(-r * .4, r * .4); c.lineTo(r * .1, r * .4); break;
    case 'gear': { const n = 8; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.283, rr = i % 2 ? r * .78 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.moveTo(r * .28, 0); c.arc(0, 0, r * .28, 0, 6.283, true); break; }
    case 'shard': c.moveTo(0, -r); c.lineTo(r * .45, r * .2); c.lineTo(-r * .2, r); c.closePath(); break;
    case 'note': c.arc(-r * .3, r * .5, r * .42, 0, 6.283); c.moveTo(r * .1, r * .5); c.lineTo(r * .1, -r); c.lineTo(r * .6, -r * .6); break;
    case 'tag': c.moveTo(-r, -r * .5); c.lineTo(r * .5, -r * .5); c.lineTo(r, 0); c.lineTo(r * .5, r * .5); c.lineTo(-r, r * .5); c.closePath(); c.moveTo(r * .55, 0); c.arc(r * .45, 0, r * .12, 0, 6.283); break;
    case 'card': c.rect(-r * .75, -r, r * 1.5, r * 2); break;
  }
}

export function initStage() {
  window.__stage?.destroy();
  const root = document.querySelector<HTMLElement>('[data-stage]'); if (!root) return;
  const word = root.querySelector<HTMLElement>('[data-stage-word]')!, zone = root.querySelector<HTMLElement>('[data-stage-slot]')!, cv = root.querySelector<HTMLCanvasElement>('[data-stage-props]')!;
  const ctx = cv.getContext('2d')!, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = SCENES[0], W = 0, H = 0, raf = 0, last = performance.now();
  type P = { x: number; y: number; r: number; a: number; ph: number };
  let ps: P[] = [];
  const spawn = (any: boolean): P => { const z = scene.particles; return { x: Math.random() * W, y: any ? Math.random() * H : (z.dir[1] >= 0 ? -40 : H + 40), r: z.size[0] + Math.random() * (z.size[1] - z.size[0]), a: Math.random() * 6.283, ph: Math.random() * 6.283 }; };
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
  const set = (i: number) => {
    scene = SCENES[i] ?? SCENES[0];
    root.dataset.scene = scene.id; root.style.setProperty('--accent', scene.accent);
    word.textContent = scene.word;
    Object.assign(zone.style, { left: scene.zone.x * 100 + '%', top: scene.zone.y * 100 + '%', width: scene.zone.w * 100 + '%', height: scene.zone.h * 100 + '%' });
    zone.dataset.mode = scene.zone.mode;
    window.__water?.setPalette(scene.water);
    ps = Array.from({ length: scene.particles.count }, () => spawn(true));
    window.__stage = api;
    if (reduce) drawFrame(0);
  };
  const drawFrame = (dt: number) => {
    ctx.clearRect(0, 0, W, H); const z = scene.particles; ctx.strokeStyle = z.hue; ctx.fillStyle = z.hue + '55'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    for (const p of ps) {
      p.y += z.dir[1] * z.speed * dt * (.6 + p.r / 40); p.x += (z.dir[0] * z.speed + Math.sin(p.ph) * 10) * dt; p.ph += dt; p.a += (z.spin * dt * Math.PI / 180) * (p.r % 2 > 1 ? 1 : -1);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); drawShape(ctx, z.shape, p.r); ctx.fill('evenodd'); ctx.stroke(); ctx.restore();
      if (p.y < -60 || p.y > H + 60 || p.x < -60 || p.x > W + 60) Object.assign(p, spawn(false), { x: Math.random() * W });
    }
  };
  const frame = (now: number) => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!document.hidden && !window.__water?.paused) drawFrame(dt); raf = requestAnimationFrame(frame); };
  const onSel = (e: Event) => set((e as CustomEvent).detail.index);
  document.addEventListener('menu:select', onSel); addEventListener('resize', size); size();
  const api = { get scene() { return scene; }, destroy() { cancelAnimationFrame(raf); document.removeEventListener('menu:select', onSel); removeEventListener('resize', size); window.__stage = undefined; } };
  set((window as any).__menu?.cur >= 0 ? (window as any).__menu.cur : 0);
  if (!reduce) raf = requestAnimationFrame(frame);
}
export function destroyStage() { window.__stage?.destroy(); }
