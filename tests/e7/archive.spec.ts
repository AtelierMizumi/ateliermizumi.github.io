import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('dev log groups the rebuild milestones by month, newest month first, one detail plate per row', async ({ page }) => {
  await page.goto('/archives/');
  await expect(page.locator('.scene__slab')).toHaveText('DEV LOG');
  const groups = await page.$$eval('.submenu__group', (h) => h.map((x) => x.textContent?.trim() ?? ''));
  expect(groups.length).toBeGreaterThan(0);
  for (const g of groups) expect(g).toMatch(/^\d{4} · \d{2}$/);
  const sorted = [...groups].sort().reverse();
  expect(groups).toEqual(sorted);
  const rows = await page.locator('[data-sub-row]').count();
  expect(rows).toBeGreaterThan(0);
  expect(await page.locator('[data-sub-panel]').count()).toBe(rows);
});
test('a row opens its commit detail inside the frame, without leaving the page', async ({ page }) => {
  await page.goto('/archives/');
  const row = page.locator('[data-sub-row]').nth(1);
  const id = await row.getAttribute('data-sub-row');
  await row.click();
  await expect(page.locator(`[data-sub-panel="${id}"]`)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/archives/');
});
test('the page does not scroll; the plate does', async ({ page }) => {
  await page.goto('/archives/');
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
});
test('no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/archives/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
