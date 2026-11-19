import { test, expect, Page } from '@playwright/test';

// Slice E5: the destination is rendered inside the view-transition snapshot; a blot (forward) or two droplets (back) only reveal it.
async function open(p: Page, path = '/') { await p.goto(path); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); }
const pseudoAnims = (p: Page) => p.evaluate(() => document.getAnimations().filter((a) => (a.effect as any)?.pseudoElement?.includes('view-transition-new')).map((a) => ({
  dur: a.effect!.getTiming().duration as number, delay: a.effect!.getTiming().delay as number, kf: a.effect!.getKeyframes() as any[] })));
const waitAnims = (p: Page) => p.waitForFunction(() => document.getAnimations().some((a) => (a.effect as any)?.pseudoElement?.includes('view-transition-new')), null, { timeout: 3000 });
const inside = (poly: string, x: number, y: number) => {
  const pts = [...poly.matchAll(/([\d.-]+)px ([\d.-]+)px/g)].map((m) => [+m[1], +m[2]]); let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; }
  return c;
};

// Real controllers on the developer's machine (and Steam's virtual pads) would press buttons during a run: every test starts with no gamepads.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('forward: a water blob (not a circle) reveals the new page, covering the whole viewport at the end', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter');
  await waitAnims(page);
  expect(await page.evaluate(() => document.documentElement.dataset.vt)).toBe('forward');
  const a = (await pseudoAnims(page))[0];
  expect(a.dur).toBeGreaterThanOrEqual(450); expect(a.dur).toBeLessThanOrEqual(600);
  expect(a.kf.length).toBeGreaterThanOrEqual(20);
  const w = 1280, h = 720;                                    // the Playwright default viewport
  const last = a.kf[a.kf.length - 1].clipPath as string;
  for (const [x, y] of [[1, 1], [w - 1, 1], [1, h - 1], [w - 1, h - 1]]) expect(inside(last, x, y), `corner ${x},${y}`).toBe(true);
  // the blot outline is wavy, not just a squashed circle: the 3rd and 5th harmonics of its radius are clearly present
  const mid = a.kf[Math.floor(a.kf.length / 2)].clipPath as string;
  const pts = [...mid.matchAll(/([\d.-]+)px ([\d.-]+)px/g)].map((m) => [+m[1], +m[2]]);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const r = pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)), mean = r.reduce((s, v) => s + v, 0) / r.length;
  const harmonic = (k: number) => { let re = 0, im = 0; r.forEach((v, i) => { const th = (2 * Math.PI * k * i) / r.length; re += v * Math.cos(th); im += v * Math.sin(th); }); return (2 * Math.hypot(re, im)) / r.length / mean; };
  expect(harmonic(3), '3rd harmonic').toBeGreaterThan(.03); expect(harmonic(5), '5th harmonic').toBeGreaterThan(.015);
  await page.waitForURL('**/journal/');
});

test('back: no custom reveal (the droplets were removed): the default cross-fade, no blob and no mask', async ({ page }) => {
  await open(page, '/journal/'); await page.keyboard.press('Escape');
  await page.waitForURL((u) => u.pathname === '/');
  expect(await page.evaluate(() => document.documentElement.dataset.vt ?? null)).toBeNull();
});

test('no view-transition animation is left behind (a stale blot would clip the next transition)', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter'); await page.waitForURL('**/journal/'); await page.waitForTimeout(900);
  expect((await pseudoAnims(page)).length).toBe(0);
  await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/'); await page.waitForTimeout(900);
  expect((await pseudoAnims(page)).length).toBe(0);
});

test('the browser back button also returns without a custom reveal', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter'); await page.waitForURL('**/journal/'); await page.waitForTimeout(800);
  await page.goBack(); await page.waitForURL((u) => u.pathname === '/');
  expect(await page.evaluate(() => document.documentElement.dataset.vt ?? null)).toBeNull();
});

test('reduced motion: no custom reveal is applied', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page); await page.keyboard.press('Enter'); await page.waitForURL('**/journal/');
  expect(await page.evaluate(() => document.documentElement.dataset.vt ?? null)).toBeNull();
});

test('every menu item reaches a screen and Esc returns home', async ({ page }) => {
  for (const [i, path] of ['/journal/', '/projects/', '/portfolio/', '/lounge/', '/archives/', '/contact/'].entries()) {
    await open(page); await page.keyboard.press(String(i + 1)); await page.keyboard.press('Enter');
    await page.waitForURL('**' + path); await expect(page.locator('[data-scene]')).toBeVisible();
    await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/');
  }
});
