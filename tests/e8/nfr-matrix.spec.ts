import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 810 },
  { width: 1280, height: 720 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];

const ROUTES = ['/', '/journal/', '/portfolio/', '/projects/', '/music/', '/lounge/', '/about/', '/archives/', '/contact/', '/config/'];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('P2-T5 NFR: 5 viewports x 7 routes = 35 checks have zero overflow-x, 0 Google Fonts, 0 console/page errors', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  const fontReqs: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      expect(overflow.scrollW, `${route} @ ${vp.width}x${vp.height}`).toBeLessThanOrEqual(overflow.innerW);
    }
  }
  expect(fontReqs).toEqual([]);
  expect(errors).toEqual([]);
});

test('P2-T5 NFR: runtime reducedMotion toggles animations & water cleanly, and webglcontextlost/restored shows fallback & recovers', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.stage === 'ready' && !!(window as any).__water, null, { timeout: 25_000 });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(100);
  await expect(page.locator('[data-water-pause]')).toBeHidden();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForTimeout(100);
  await expect(page.locator('[data-water-pause]')).toBeVisible();

  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas[data-hero]')!;
    c.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  });
  expect(await page.evaluate(() => document.body.dataset.stage)).toBe('fallback');
  await expect(page.locator('.stage-fallback')).toBeVisible();

  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas[data-hero]')!;
    c.dispatchEvent(new Event('webglcontextrestored'));
  });
  expect(await page.evaluate(() => document.body.dataset.stage)).toBe('ready');
  await expect(page.locator('.stage-fallback')).toBeHidden();
});

test('P2-T5 NFR: WCAG contrast >= 4.5:1 on text plates across all 9 submenus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  const targets = [
    { route: '/journal/', sel: '.submenu__row:not([data-list-selected])' },
    { route: '/portfolio/', sel: '.submenu__row:not([data-list-selected])' },
    { route: '/projects/', sel: '.submenu__row:not([data-list-selected])' },
    { route: '/music/', sel: '.scene__body' },
    { route: '/lounge/', sel: '.scene__body' },
    { route: '/about/', sel: '.submenu__row:not([data-list-selected])' },
    { route: '/archives/', sel: '.submenu__row:not([data-list-selected])' },
    { route: '/contact/', sel: '.submenu__row:not([data-list-selected])' },
    { route: '/config/', sel: '.scene__body' },
  ];

  for (const t of targets) {
    await page.goto(t.route, { waitUntil: 'domcontentloaded' });
    const ratio = await page.evaluate((sel) => {
      const el = document.querySelector(sel)!;
      const cs = getComputedStyle(el);
      const nums = (s: string) => s.match(/[\d.]+/g)!.map(Number);
      const [br, bg, bb, ba = 1] = nums(cs.backgroundColor);
      const [fr, fg, fb] = nums(cs.color);
      const lum = (r: number, g: number, b: number) => {
        const f = (v: number) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      // Worst-case composite: light backdrop if dark plate, dark backdrop if light plate
      const darkText = lum(fr, fg, fb) < 0.25;
      const backdrop = darkText ? [10, 43, 176] : [255, 255, 255];
      const mr = br * ba + backdrop[0] * (1 - ba);
      const mg = bg * ba + backdrop[1] * (1 - ba);
      const mb = bb * ba + backdrop[2] * (1 - ba);
      const L1 = lum(fr, fg, fb);
      const L2 = lum(mr, mg, mb);
      return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    }, t.sel);
    expect(ratio, `Contrast on ${t.route} (${t.sel})`).toBeGreaterThanOrEqual(4.5);
  }
});
