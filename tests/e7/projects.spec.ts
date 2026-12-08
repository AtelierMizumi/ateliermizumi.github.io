import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('projects lists the six confirmed projects in the frame', async ({ page }) => {
  await page.goto('/projects/');
  await expect(page.locator('.scene__slab')).toHaveText('PROJECTS');
  const names = await page.$$eval('[data-projects] strong', (s) => s.map((x) => x.textContent));
  expect(names).toEqual(['mizu-l2d', 'KotobaFlow', 'RiceBoot', 'Atelier6K', 'mizu-fetch', 'miraigo']);
});
test('external links open safely; miraigo has none', async ({ page }) => {
  await page.goto('/projects/');
  const links = await page.$$eval('[data-projects] a', (a) => a.map((x) => [x.getAttribute('target'), x.getAttribute('rel')]));
  expect(links).toHaveLength(5);
  for (const [t, r] of links) { expect(t).toBe('_blank'); expect(r).toContain('noopener'); }
});
test('Esc returns to the home', async ({ page }) => {
  await page.goto('/projects/'); await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/');
});
