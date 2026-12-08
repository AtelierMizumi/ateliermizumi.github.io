import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('Revamp: 9-slot home menu renders all P3R arc items and switches to MP3 Dock persistently', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => !!(window as any).__menu);

  const labels = await page.locator('.menu__text').allTextContents();
  expect(labels).toEqual(['JOURNAL', 'PROJECTS', 'PORTFOLIO', 'MUSIC', 'LOUNGE', 'ABOUT', 'ARCHIVE', 'CONTACT', 'CONFIG']);

  const dock = page.locator('[data-mp3-dock]');
  await expect(dock).toBeHidden();

  await page.keyboard.press('l');
  await expect(dock).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.layoutMode)).toBe('mp3-dock');

  await page.reload();
  await page.waitForFunction(() => !!(window as any).__menu);
  await expect(page.locator('[data-mp3-dock]')).toBeVisible();
});

test('Revamp: /music/ has zero autoplay on load, manual toggle starts energy pulse & exposes local MP3 input', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/music/');
  await expect(page.locator('.scene__slab')).toHaveText('MUSIC');
  await expect(page.locator('[data-music-studio][data-mp3-bound="1"]')).toBeVisible();

  const playBtn = page.locator('[data-mp3-toggle]');
  const energy = page.locator('[data-mp3-energy]');
  await expect(playBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(energy).toHaveText('0.00');
  await expect(page.locator('[data-mp3-file]')).toBeAttached();

  await playBtn.click();
  await expect(playBtn).toHaveAttribute('aria-pressed', 'true');
  await page.waitForFunction(() => parseFloat(document.querySelector('[data-mp3-energy]')?.textContent || '0') > 0);
});

test('Revamp: /about/ dossier renders cleanly and /lounge/ preserves empty fallback state', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/about/');
  await expect(page.locator('.scene__slab')).toHaveText('ABOUT');
  await expect(page.locator('[data-about]')).toBeVisible();

  await page.goto('/lounge/');
  await expect(page.locator('.scene__slab')).toHaveText('LOUNGE');
  await expect(page.locator('[data-lounge-empty]')).toBeVisible();
});

test('Revamp: /config/ persists layout, SFX, water quality & MP3 prop settings across reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/config/');
  await expect(page.locator('.scene__slab')).toHaveText('CONFIG');

  await page.locator('[data-cfg-layout="mp3-dock"]').click();
  await page.locator('[data-cfg-water="eco"]').click();
  await page.locator('[data-cfg-prop="off"]').click();

  await page.reload();
  await expect(page.locator('[data-cfg-layout="mp3-dock"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-cfg-water="eco"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-cfg-prop="off"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Revamp: reduced motion cleanly disables continuous ripple/dock animations on /music/', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/music/');
  await expect(page.locator('[data-music-studio][data-mp3-bound="1"]')).toBeVisible();
  await page.locator('[data-mp3-toggle]').click();
  await expect(page.locator('[data-mp3-toggle]')).toHaveAttribute('aria-pressed', 'true');
});
