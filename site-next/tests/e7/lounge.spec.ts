import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('empty track list shows a plain empty state and no audio element', async ({ page }) => {
  await page.goto('/lounge/');
  await expect(page.locator('.scene__slab')).toHaveText('LOUNGE');
  await expect(page.locator('[data-lounge-empty]')).toBeVisible(); await expect(page.locator('audio')).toHaveCount(0);
});
test('no media autoplays', async ({ page }) => {
  await page.goto('/lounge/'); await expect(page.locator('audio[autoplay]')).toHaveCount(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('audio')].every((a) => a.paused))).toBe(true);
});
test('no horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/lounge/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('Esc returns to the home', async ({ page }) => {
  await page.goto('/lounge/'); await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/');
});
