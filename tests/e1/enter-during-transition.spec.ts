import { test, expect } from '@playwright/test';

// Known bug: a navigation started while the 560 ms droplets still run was dropped by the router.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('Enter pressed while the droplets still run opens the selected scene', async ({ page }) => {
  await page.goto('/journal/'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => location.pathname === '/' && !!(window as any).__menu && !!document.documentElement.dataset.vt);
  expect(await page.evaluate(() => !!document.documentElement.dataset.vt), 'droplets still running').toBe(true);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/journal/', { timeout: 4000 });
});
