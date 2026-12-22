import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('P2-T2: /journal/ & /posts/[slug]/ render via SceneFrame, 0 Google Fonts, ghost character alpha <= 0.40, water pause works', async ({ page }) => {
  const fontReqs: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/journal/');
  await expect(page.locator('.scene--journal')).toBeVisible();
  await expect(page.locator('.scene__slab')).toHaveText('JOURNAL');

  const presetRaw = await page.locator('script[data-stage-preset-json]').textContent();
  expect(presetRaw).toBeTruthy();
  const preset = JSON.parse(presetRaw!);
  expect(preset.sceneId).toBe('journal');
  expect(preset.shaderProfile).toBe('p3r-closeup-soft');
  expect(preset.characterMode).toBe('ghost');
  expect(preset.ghostAlpha).toBeLessThanOrEqual(0.4);

  const pauseBtn = page.locator('[data-water-pause]');
  await expect(pauseBtn).toBeVisible();
  expect(await pauseBtn.getAttribute('aria-pressed')).toBe('false');
  await page.keyboard.press('p');
  expect(await pauseBtn.getAttribute('aria-pressed')).toBe('true');

  // Open first post and confirm SceneFrame + 0 Google Fonts + Esc -> /journal/
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.pathname.startsWith('/posts/'), null, { timeout: 10_000 });
  await expect(page.locator('.scene--journal.scene--wide')).toBeVisible();
  await expect(page.locator('script[data-stage-preset-json]')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => location.pathname === '/journal/', null, { timeout: 10_000 });
  expect(fontReqs).toEqual([]);
});

test('P2-T2: /portfolio/ uses SceneFrame with p3r-graphic-flat preset and R_disc + 4px curved SVG textPath', async ({ page }) => {
  const fontReqs: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/portfolio/');
  await expect(page.locator('.scene--portfolio')).toBeVisible();
  await expect(page.locator('.scene__slab')).toHaveText('PORTFOLIO');

  const presetRaw = await page.locator('script[data-stage-preset-json]').textContent();
  expect(presetRaw).toBeTruthy();
  const preset = JSON.parse(presetRaw!);
  expect(preset.sceneId).toBe('portfolio');
  expect(preset.shaderProfile).toBe('p3r-graphic-flat');
  expect(preset.characterMode).toBe('hero');

  const curved = page.locator('svg[data-curved-text]');
  await expect(curved).toBeVisible();
  const radii = await curved.evaluate((el) => ({
    disc: Number(el.getAttribute('data-disc-radius')),
    track: Number(el.getAttribute('data-track-radius')),
    text: el.querySelector('textPath')?.textContent ?? '',
  }));
  expect(radii.disc).toBeGreaterThan(0);
  expect(radii.track).toBe(radii.disc + 4);
  expect(radii.text).toContain('PORTFOLIO');
  expect(fontReqs).toEqual([]);
});

test('Atelier6K series filter on /journal/?series=atelier6k and SeriesNav on /posts/atelier6k-chiec-keypad-dau-tien/', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/journal/?series=atelier6k', { waitUntil: 'domcontentloaded' });

  const banner = page.locator('[data-series-banner]');
  await expect(banner).toBeVisible();
  await expect(banner.locator('[data-series-label]')).toContainText('Atelier6K Hardware Devlog (1 bài)');
  await expect(banner.locator('[data-series-spoke]')).toBeVisible();

  const visibleItems = page.locator('.submenu__li:visible');
  await expect(visibleItems).toHaveCount(1);
  await expect(visibleItems.first()).toContainText('Atelier6K: chiếc keypad đầu tiên');
  await expect(page.locator('[data-sub-panel]:not([hidden]) h2')).toContainText('Atelier6K: chiếc keypad đầu tiên');

  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.pathname === '/posts/atelier6k-chiec-keypad-dau-tien/', null, { timeout: 10_000 });

  const seriesNav = page.locator('[data-series-nav="atelier6k"]');
  await expect(seriesNav).toBeVisible();
  await expect(seriesNav.locator('a[href="/atelier-keypad/#rev0"]')).toBeVisible();
  await expect(seriesNav.locator('a[href="/atelier-keypad/#rev1"]')).toBeVisible();
  await expect(seriesNav.locator('a[href="/atelier-keypad/#rev2"]')).toBeVisible();
});
