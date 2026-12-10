import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('archive groups every published post under a year heading, newest year first', async ({ page }) => {
  await page.goto('/archives/');
  await expect(page.locator('.scene__slab')).toHaveText('ARCHIVE');
  const years = (await page.$$eval('.submenu__group', (h) => h.map((x) => Number(x.textContent))));
  expect(years.length).toBeGreaterThan(0); expect([...years].sort((a, b) => b - a)).toEqual(years);
  const feed = await (await page.request.get('/sitemap.xml')).text();
  const postUrls = new Set([...feed.matchAll(/\/posts\/([^/<]+)\//g)].map((m) => m[1]));
  expect(await page.locator('[data-sub-panel] a.submenu__link').count()).toBe(postUrls.size);
});
test('a post opens inside the frame', async ({ page }) => {
  await page.goto('/archives/'); await page.locator('[data-sub-row]').first().click(); await page.waitForURL(/\/posts\//);
  await expect(page.locator('.scene__slab')).toBeVisible();
});
test('the page does not scroll; the plate does', async ({ page }) => {
  await page.goto('/archives/');
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
});
test('no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/archives/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
