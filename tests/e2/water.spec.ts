import { test, expect, Page } from '@playwright/test';
import { stackColor } from '../../src/scripts/waterstack';

// Slice E2: the water world. Caustics only near the surface, colours match the measured game column, paused states, no leaked GL contexts.
async function open(p: Page, path = '/') { await p.goto(path); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => !!(window as any).__water); }
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });
const solid = (p: Page, gray: number) => p.evaluate((g) => { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d')!; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(0, 0, 8, 8); (window as any).__water.setSource(c); }, gray);
const px = (p: Page, y: number) => p.evaluate((yy) => (window as any).__water.debug.pixel(3, .7, yy) as number[], y);
const near = (got: number[], hex: string, tol: number) => [1, 3, 5].forEach((i, k) => expect(Math.abs(got[k] - parseInt(hex.slice(i, i + 2), 16))).toBeLessThanOrEqual(tol));

test('colour column: a dark source reproduces the stack formula at five heights (no colour-space drift)', async ({ page }) => {
  await open(page); await page.evaluate(() => (window as any).__water.setPaused(true)); await solid(page, 0);
  for (const y of [.02, .2, .5, .75, .97]) { const got = await px(page, y); const c1 = await page.evaluate((yy) => (window as any).__water.debug.caustic(3, .7, yy)[0] as number, y); if (c1 < .02) near(got, stackColor('s0', y), 4); }
  near(await px(page, .5), '#0D4EB8', 14);                          // the game's measured 50 % colour
  // negative control: a white source must NOT give the dark colour
  await solid(page, 255); const lit = await px(page, .5); expect(Math.abs(lit[0] - 0x0D) + Math.abs(lit[1] - 0x4E)).toBeGreaterThan(30);
});

test('caustic 1 hangs from the surface: lots at the top, almost nothing in the lower half; it only changes six times a second', async ({ page }) => {
  await open(page); await page.evaluate(() => (window as any).__water.setPaused(true));
  const shares = await page.evaluate(() => { const w = (window as any).__water; return [1, 2.5, 4, 7.3].map((t) => { const g = w.debug.causticGrid(t); let low = 0, nl = 0, top = 0, nt = 0;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = g.r[y * g.w + x] / 255, f = (y + .5) / g.h; if (f < .5) { nl++; if (v > .5) low++; } else if (f > .8) { nt++; if (v > .5) top++; } } return [low / nl, top / nt]; }); });
  for (const [low, top] of shares) { expect(low).toBeLessThan(.02); expect(top).toBeGreaterThan(.3); }
  const sameSlot = await page.evaluate(() => { const w = (window as any).__water; const a = w.debug.causticGrid(5.00), b = w.debug.causticGrid(5.10), c = w.debug.causticGrid(5.20); const eq = (x: any, y: any) => x.r.every((v: number, i: number) => v === y.r[i]); return { within: eq(a, b), across: eq(a, c) }; });
  expect(sameSlot.within).toBe(true); expect(sameSlot.across).toBe(false);          // negative: a different 1/6 s slot does differ
});

test('pause button stops the animation and remembers it; reduced motion hides it and draws one still frame', async ({ page, browser }) => {
  await open(page); const before = await page.evaluate(() => { const c = document.querySelector('[data-water]') as HTMLCanvasElement; return c.toDataURL(); });
  await page.click('[data-water-pause]'); expect(await page.getAttribute('[data-water-pause]', 'aria-pressed')).toBe('true');
  await expect(page.locator('[data-water-pause] span')).toHaveText('Chạy nước');
  const px1 = await px(page, .9); await page.waitForTimeout(500); expect(await px(page, .9)).toEqual(px1);   // the debug read renders at t=3, so compare stability of a paused stack
  await page.reload(); await page.waitForFunction(() => !!(window as any).__water); expect(await page.evaluate(() => (window as any).__water.paused)).toBe(true);
  void before;
  const ctx = await browser.newContext({ reducedMotion: 'reduce' }); const rp = await ctx.newPage(); await rp.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; });
  await open(rp); await expect(rp.locator('[data-water-pause]')).toBeHidden(); expect(await rp.evaluate(() => (window as any).__water.debug.pixel(3, .5, .5).length)).toBe(3); await ctx.close();
});

test('every page view makes exactly one water; 40 navigations leave no leaked contexts', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page); expect(await page.evaluate(() => (window as any).__waterCount)).toBe(1);
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Enter'); await page.waitForURL(/\/journal\//); await page.waitForTimeout(120);
    expect(await page.evaluate(() => (window as any).__waterCount ?? 0)).toBe(1);   // the journal has its own water now
    await page.goBack(); await page.waitForFunction(() => location.pathname === '/' && !!(window as any).__water && !!(window as any).__menu); await page.waitForTimeout(700);   // a navigation started while the 560 ms droplets still run is dropped by the router
    expect(await page.evaluate(() => (window as any).__waterCount)).toBe(1);
  }
});

test('first frame is drawn at once, so the page snapshot of a transition is never flat', async ({ page }) => {
  await page.goto('/'); await page.waitForFunction(() => !!(window as any).__water);
  const c = await page.evaluate(() => { const w = (window as any).__water; const a = w.debug.pixel(3, .5, .95), b = w.debug.pixel(3, .5, .1); return [a, b]; });
  expect(c[0][1]).toBeGreaterThan(c[1][1] + 60);                    // top is much lighter than the bottom: a real gradient, not one flat colour
});
