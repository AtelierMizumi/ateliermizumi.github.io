import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('journal lists every published post, newest first, on the water', async ({ page }) => {
  await page.goto('/journal/'); await page.waitForFunction(() => !!(window as any).__water);
  const hrefs = await page.$$eval('[data-sub-panel] a.submenu__link', (a) => a.map((x) => x.getAttribute('href')));
  const feed = await (await page.request.get('/sitemap.xml')).text();
  const postUrls = [...feed.matchAll(/\/posts\/([^/<]+)\//g)].map((m) => m[1]);
  expect(hrefs.length).toBeGreaterThanOrEqual(5); expect(hrefs.length).toBe(new Set(postUrls).size);
  const dates = await page.$$eval('[data-sub-panel] time', (t) => t.map((x) => x.getAttribute('datetime')!));
  expect([...dates].sort().reverse()).toEqual(dates);
});
test('a post opens inside the frame and Esc returns to the journal, not the home', async ({ page }) => {
  await page.goto('/journal/'); await page.keyboard.press('Enter'); await page.waitForURL(/\/posts\//);
  await expect(page.locator('.post > h2:first-child')).toBeVisible(); await expect(page.locator('.scene__slab')).toHaveText('JOURNAL');
  await page.keyboard.press('Escape'); await page.waitForURL(/\/journal\/$/);
  await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/');
});
test('reading plate is dark enough for the text (contrast against the brightest water)', async ({ page }) => {
  await page.goto('/journal/'); await page.waitForFunction(() => !!(window as any).__water);
  const [bg, fg] = await page.evaluate(() => { const b = document.querySelector('.submenu__row:not([data-list-selected])')!; const c = getComputedStyle(b); return [c.backgroundColor, c.color]; });
  const n = (s: string) => s.match(/[\d.]+/g)!.map(Number); const [r, g, bl, a = 1] = n(bg); const lum = (r: number, g: number, b: number) => { const f = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const water = [255, 255, 255]; const mixed = [r, g, bl].map((v, i) => v * a + water[i] * (1 - a)); const [fr, fg2, fb] = n(fg);
  const L1 = lum(fr, fg2, fb), L2 = lum(mixed[0], mixed[1], mixed[2]); expect((Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05)).toBeGreaterThan(7);   // worst case: pure white water behind
});
test('water is mounted once on the journal and released when leaving', async ({ page }) => {
  await page.goto('/journal/'); await page.waitForFunction(() => (window as any).__waterCount === 1);
  await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/'); await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).__waterCount)).toBe(1);   // the home's own water, not a leaked second one
});
void readdirSync;
