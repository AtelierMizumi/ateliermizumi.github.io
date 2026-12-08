import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('RF5: Be Vietnam Pro 900 italic font loads cleanly with zero Google Fonts requests', async ({ page }) => {
  const fontRequests: string[] = [];
  page.on('request', (req) => {
    const u = req.url();
    if (u.includes('fonts.googleapis.com') || u.includes('fonts.gstatic.com')) {
      fontRequests.push(u);
    }
  });

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  expect(fontRequests).toEqual([]);
  const loaded = await page.evaluate(() => document.fonts.check('italic 900 48px "Be Vietnam Pro"'));
  expect(loaded).toBe(true);
});

test('MAIN composition matches P3R interlock: left white slanted slab, menu center 38..65% viewport, open right underwater + status rail, zero .home__util', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => (window as any).__menu);

  expect(await page.locator('.home__util').count()).toBe(0);
  await expect(page.locator('.home__slab--left')).toBeVisible();
  await expect(page.locator('.home__rail')).toBeVisible();

  const metrics = await page.evaluate(() => {
    const W = window.innerWidth;
    const slab = document.querySelector('.home__slab--left')!;
    const slabBox = slab.getBoundingClientRect();
    const clip = getComputedStyle(slab).clipPath;
    const menu = document.querySelector('.menu')!;
    const menuBox = menu.getBoundingClientRect();
    const menuCenterX = menuBox.left + menuBox.width / 2;
    return { W, slabLeft: slabBox.left, clip, menuCenterX, menuLeft: menuBox.left, menuRight: menuBox.right };
  });

  expect(metrics.slabLeft).toBeLessThanOrEqual(0);
  expect(metrics.clip).toContain('polygon');
  expect(metrics.menuCenterX).toBeGreaterThanOrEqual(0.38 * metrics.W);
  expect(metrics.menuCenterX).toBeLessThanOrEqual(0.65 * metrics.W);
});

test('Diegetic [P] water pause and [R] replay controls sit inside .guide with WCAG hit area >= 40x40px and toggle aria-pressed', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => !!(window as any).__water);

  const pauseBtn = page.locator('.guide [data-water-pause]');
  const replayBtn = page.locator('.guide [data-replay]');
  await expect(pauseBtn).toBeVisible();
  await expect(replayBtn).toBeVisible();

  const pBox = await pauseBtn.boundingBox();
  const rBox = await replayBtn.boundingBox();
  expect(pBox!.width).toBeGreaterThanOrEqual(40);
  expect(pBox!.height).toBeGreaterThanOrEqual(40);
  expect(rBox!.width).toBeGreaterThanOrEqual(40);
  expect(rBox!.height).toBeGreaterThanOrEqual(40);

  const before = await pauseBtn.getAttribute('aria-pressed');
  await pauseBtn.click();
  const after = await pauseBtn.getAttribute('aria-pressed');
  expect(after).not.toBe(before);
});

test('Confetti polygon FX + WebGL realtime character <canvas data-hero> mounts with hero:ready and 0 console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready', null, { timeout: 20_000 });

  await expect(page.locator('canvas[data-hero]')).toBeVisible();
  await expect(page.locator('canvas[data-fx]')).toBeVisible();

  const dims = await page.evaluate(async () => {
    const hero = document.querySelector<HTMLCanvasElement>('canvas[data-hero]')!;
    const fx = document.querySelector<HTMLCanvasElement>('canvas[data-fx]')!;
    const nonTransparentLeftHalf = await new Promise<number>((resolve) => {
      requestAnimationFrame(() => {
        const probe = document.createElement('canvas');
        const sw = Math.min(320, hero.width);
        const sh = Math.min(180, hero.height);
        probe.width = sw;
        probe.height = sh;
        const ctx = probe.getContext('2d')!;
        ctx.drawImage(hero, 0, 0, sw, sh);
        const data = ctx.getImageData(0, 0, Math.floor(sw * 0.5), sh).data;
        let count = 0;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] > 16) count++;
        }
        resolve(count);
      });
    });
    const heroState = (window as any).__hero;
    return {
      hw: hero.width,
      hh: hero.height,
      fw: fx.width,
      fh: fx.height,
      nonTransparentLeftHalf,
      hairDepthMs: heroState?.hairDepthMs ?? null,
      geometries: heroState?.memory?.geometries ?? 0,
    };
  });
  expect(dims.hw).toBeGreaterThan(0);
  expect(dims.hh).toBeGreaterThan(0);
  expect(dims.fw).toBeGreaterThan(0);
  expect(dims.fh).toBeGreaterThan(0);
  expect(dims.nonTransparentLeftHalf).toBeGreaterThan(200);
  expect(typeof dims.hairDepthMs).toBe('number');
  expect(dims.geometries).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Menu adjacent overlap <= 20% across all 6 selection states and left white slab stays bright behind MINH THUAN', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => (window as any).__menu && document.body.dataset.stage === 'ready', null, { timeout: 20_000 });

  const maxOverlap = await page.evaluate(() => {
    const area = (p: number[][]) => Math.abs(p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length];
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0)) / 2;
    const clip = (subj: number[][], clipP: number[][]) => {
      let out = subj;
      const n = clipP.length;
      const side = (a: number[], b: number[], p: number[]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      const ccw = side(clipP[0], clipP[1], clipP[2]) > 0;
      for (let i = 0; i < n && out.length; i++) {
        const a = clipP[i], b = clipP[(i + 1) % n], inp = out;
        out = [];
        const inside = (p: number[]) => (ccw ? side(a, b, p) >= 0 : side(a, b, p) <= 0);
        const inter = (p: number[], q: number[]) => {
          const sp = side(a, b, p), sq = side(a, b, q), t = sp / (sp - sq);
          return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
        };
        for (let j = 0; j < inp.length; j++) {
          const p = inp[j], q = inp[(j + 1) % inp.length];
          if (inside(p)) {
            out.push(p);
            if (!inside(q)) out.push(inter(p, q));
          } else if (inside(q)) {
            out.push(inter(p, q));
          }
        }
      }
      return out;
    };
    const items = [...document.querySelectorAll<HTMLElement>('.menu__item')];
    const lis = items.map((a) => a.parentElement!);
    let worst = 0;
    for (let sel = 0; sel < items.length; sel++) {
      (window as any).__menu.select(sel, false);
      document.getAnimations().forEach((a) => {
        if (a.effect?.getTiming().iterations !== Infinity) a.finish();
      });
      const base = items.map((el, k) => {
        const sv = [el.style.rotate, el.style.scale, lis[k].style.translate];
        const tr = lis[k].style.translate;
        el.style.rotate = '0deg';
        el.style.scale = '1';
        lis[k].style.translate = '0 0';
        const r = el.getBoundingClientRect();
        el.style.rotate = sv[0];
        el.style.scale = sv[1];
        lis[k].style.translate = sv[2];
        const fs = parseFloat(getComputedStyle(el).fontSize);
        const m = (tr || '0 0').split(' ').map((v) => parseFloat(v) * fs);
        return { r, rot: parseFloat(getComputedStyle(el).getPropertyValue('--rot')), sc: k === sel ? 1.3 : 1, dx: m[0] || 0, dy: m[1] || 0 };
      });
      const quads = base.map((b) => {
        const cx = b.r.left + b.r.width / 2 + b.dx, cy = b.r.top + b.r.height / 2 + b.dy;
        const a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
          const px = x * b.r.width / 2 * b.sc, py = y * b.r.height / 2 * b.sc;
          return [cx + px * c - py * s, cy + px * s + py * c];
        });
      });
      for (let i = 0; i + 1 < quads.length; i++) {
        const inter = clip(quads[i], quads[i + 1]);
        const f = inter.length >= 3 ? area(inter) / Math.min(area(quads[i]), area(quads[i + 1])) : 0;
        if (f > worst) worst = f;
      }
    }
    return worst;
  });
  expect(maxOverlap).toBeLessThanOrEqual(0.20);

  const slabInfo = await page.evaluate(() => {
    const slab = document.querySelector('.home__slab--left')!;
    const bg = getComputedStyle(slab).backgroundColor;
    const zOf = (sel: string) => Number(getComputedStyle(document.querySelector(sel)!).zIndex);
    const zOrder = {
      slab: zOf('.home__slab--left'),
      name: zOf('.home__name'),
      hero: zOf('.stage__hero'),
      fx: zOf('.stage__fx'),
      count: zOf('.home__count'),
      menu: zOf('.menu'),
      guide: zOf('.guide'),
    };
    const hero = document.querySelector<HTMLCanvasElement>('canvas[data-hero]')!;
    const probe = document.createElement('canvas');
    probe.width = 144;
    probe.height = 81;
    const ctx = probe.getContext('2d')!;
    ctx.drawImage(hero, 0, 0, 144, 81);
    // Sample far-left visible strip x = 0.02..0.06 (MINH THUAN)
    const data = ctx.getImageData(3, 16, 6, 50).data;
    let opaqueDark = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 128 && data[i] < 150) opaqueDark++;
    }
    return { bg, zOrder, opaqueDark };
  });
  expect(slabInfo.bg).toBe('rgb(247, 251, 255)');
  expect(slabInfo.zOrder.slab).toBeLessThan(slabInfo.zOrder.name);
  expect(slabInfo.zOrder.name).toBeLessThan(slabInfo.zOrder.hero);
  expect(slabInfo.zOrder.hero).toBeLessThan(slabInfo.zOrder.fx);
  expect(slabInfo.zOrder.fx).toBeLessThan(slabInfo.zOrder.count);
  expect(slabInfo.zOrder.count).toBeLessThan(slabInfo.zOrder.menu);
  expect(slabInfo.zOrder.menu).toBeLessThan(slabInfo.zOrder.guide);
  expect(slabInfo.opaqueDark).toBeLessThan(20);
});

test('Mobile 390x844 keeps hero canvas face/eyes clear of .guide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready', null, { timeout: 20_000 });

  const guideOverlap = await page.evaluate(() => {
    const guide = document.querySelector('.guide')!.getBoundingClientRect();
    const hero = document.querySelector<HTMLCanvasElement>('canvas[data-hero]')!;
    const probe = document.createElement('canvas');
    probe.width = 390;
    probe.height = 844;
    const ctx = probe.getContext('2d')!;
    ctx.drawImage(hero, 0, 0, 390, 844);
    const gx = Math.max(0, Math.floor(guide.left));
    const gy = Math.max(0, Math.floor(guide.top));
    const gw = Math.min(390 - gx, Math.floor(guide.width));
    const gh = Math.min(844 - gy, Math.floor(guide.height));
    const data = ctx.getImageData(gx, gy, gw, gh).data;
    let nonZero = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 32) nonZero++;
    }
    return nonZero / (gw * gh);
  });
  expect(guideOverlap).toBeLessThan(0.08);
});

test('Hero framingMetrics across 1440x810, 768x1024, 390x844 + magenta hair accent & ice-blue blouse contrast', async ({ page }) => {
  const viewports = [
    { width: 1440, height: 810, uMin: 0.15, uMax: 0.37, vMin: 0.42, vMax: 0.80, menuBandMax: 0.42 },
    { width: 768, height: 1024, uMin: 0.14, uMax: 0.39, vMin: 0.40, vMax: 0.80, menuBandMax: 0.42 },
    { width: 390, height: 844, uMin: 0.14, uMax: 0.44, vMin: 0.48, vMax: 0.80, menuBandMax: 0.39 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await page.waitForFunction(() => document.body.dataset.stage === 'ready', null, { timeout: 20_000 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    const fm = await page.evaluate(() => (window as any).__hero.framingMetrics());
    expect(fm.leftEye).not.toBeNull();
    expect(fm.rightEye).not.toBeNull();
    for (const eye of [fm.leftEye, fm.rightEye]) {
      expect(eye[0]).toBeGreaterThanOrEqual(vp.uMin);
      expect(eye[0]).toBeLessThanOrEqual(vp.uMax);
      expect(eye[1]).toBeGreaterThanOrEqual(vp.vMin);
      expect(eye[1]).toBeLessThanOrEqual(vp.vMax);
    }
    expect(fm.charXMaxInMenuBand).toBeLessThanOrEqual(vp.menuBandMax);

    if (vp.width === 1440) {
      const pxStats = await page.evaluate(() => {
        (window as any).__hero.framingMetrics();
        const hero = document.querySelector<HTMLCanvasElement>('canvas[data-hero]')!;
        const probe = document.createElement('canvas');
        probe.width = 1440;
        probe.height = 810;
        const ctx = probe.getContext('2d')!;
        ctx.drawImage(hero, 0, 0, 1440, 810);
        const data = ctx.getImageData(0, 0, 1440, 810).data;
        let magentaPx = 0;
        let blousePx = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 180) continue;
          if (r > 210 && g < 95 && b > 105 && b < 175 && r - g > 130) {
            magentaPx++;
          }
          // #DCEEFF (220,238,255) & #8FC2FA (143,194,250) vs #F7FBFF (247,251,255)
          if (b >= 230 && g >= 175 && r <= 232 && b - r >= 25) {
            blousePx++;
          }
        }
        return { magentaPx, blousePx };
      });
      expect(pxStats.magentaPx).toBeGreaterThanOrEqual(120);
      expect(pxStats.blousePx).toBeGreaterThanOrEqual(500);
    }
  }
});
