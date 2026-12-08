import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('contact lists email, GitHub and osu!', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page.locator('.scene__slab')).toHaveText('CONTACT');
  const hrefs = await page.$$eval('[data-contacts] a', (a) => a.map((x) => x.getAttribute('href')));
  expect(hrefs).toEqual(['mailto:me@minhthuan.dev', 'https://github.com/AtelierMizumi', 'https://osu.ppy.sh/u/thuanc177']);
});
test('there is no form', async ({ page }) => { await page.goto('/contact/'); await expect(page.locator('form')).toHaveCount(0); });
test('http links are safe', async ({ page }) => {
  await page.goto('/contact/');
  const links = await page.$$eval('[data-contacts] a[href^="http"]', (a) => a.map((x) => [x.getAttribute('target'), x.getAttribute('rel')]));
  expect(links).toHaveLength(2);
  for (const [t, r] of links) { expect(t).toBe('_blank'); expect(r).toContain('noopener'); }
});
test('no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/contact/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
