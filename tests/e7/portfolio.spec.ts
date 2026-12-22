import { test, expect } from '@playwright/test';
import { portfolio } from '../../src/data/portfolio';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('portfolio shows the name and facts inside the frame', async ({ page }) => {
  await page.goto('/portfolio/');
  await expect(page.locator('.scene__slab')).toHaveText('PORTFOLIO');
  await expect(page.locator('[data-portfolio] h2')).toHaveText(portfolio.name);
  await expect(page.locator('[data-portfolio] li')).toHaveCount(portfolio.facts.length);
  await expect(page.locator('[data-sub-row]')).toHaveCount(1 + portfolio.links.length);
});
test('no CV link while cv is unset', async ({ page }) => {
  expect(portfolio.cv).toBeUndefined();
  await page.goto('/portfolio/'); await expect(page.locator('[data-cv]')).toHaveCount(0);
});
test('external links are safe', async ({ page }) => {
  await page.goto('/portfolio/');
  const links = await page.$$eval('.submenu__link[href^="http"]', (a) => a.map((x) => [x.getAttribute('target'), x.getAttribute('rel')]));
  expect(links.length).toBeGreaterThan(0);
  for (const [t, r] of links) { expect(t).toBe('_blank'); expect(r).toContain('noopener'); }
});
test('no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/portfolio/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('Esc returns to the home', async ({ page }) => {
  await page.goto('/portfolio/'); await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/');
});
