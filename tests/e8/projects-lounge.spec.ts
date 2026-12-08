import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('P2-T3: /projects/ uses SceneFrame, 0 Google Fonts, p3r-graphic-flat preset, and lists 6 projects', async ({ page }) => {
  const fontReqs: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/projects/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.scene--projects')).toBeVisible();
  await expect(page.locator('.scene__slab')).toHaveText('PROJECTS');

  await expect(page.locator('script[data-stage-preset-json]')).toHaveCount(1);
  const presetRaw = await page.locator('script[data-stage-preset-json]').textContent();
  const preset = JSON.parse(presetRaw!);
  expect(preset.sceneId).toBe('projects');
  expect(preset.shaderProfile).toBe('p3r-graphic-flat');
  expect(preset.characterMode).toBe('hero');

  const names = await page.$$eval('[data-projects] strong', (s) => s.map((x) => x.textContent));
  expect(names).toEqual(['mizu-l2d', 'KotobaFlow', 'RiceBoot', 'Atelier6K / Atelier6K HE', 'mizu-fetch', 'miraigo']);

  const a6kHrefs = await page.$$eval('.projects__item--multi .projects__link', (els) =>
    els.map((el) => el.getAttribute('href')),
  );
  expect(a6kHrefs).toEqual([
    '/atelier-keypad/',
    '/atelier-keypad/?lang=ja#rev2',
    '/journal/?series=atelier6k',
    'https://github.com/AtelierMizumi/atelier-keypad',
  ]);
  expect(fontReqs).toEqual([]);
});

test('P2-T3: /lounge/ uses SceneFrame, 0 Google Fonts, mini-fall preset, safe empty state, 0 audio autoplay', async ({ page }) => {
  const fontReqs: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/lounge/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.scene--lounge')).toBeVisible();
  await expect(page.locator('.scene__slab')).toHaveText('LOUNGE');

  await expect(page.locator('script[data-stage-preset-json]')).toHaveCount(1);
  const presetRaw = await page.locator('script[data-stage-preset-json]').textContent();
  const preset = JSON.parse(presetRaw!);
  expect(preset.sceneId).toBe('lounge');
  expect(preset.shaderProfile).toBe('p3r-graphic-flat');
  expect(preset.characterMode).toBe('mini-fall');

  await expect(page.locator('[data-lounge-empty]')).toBeVisible();
  await expect(page.locator('audio[autoplay]')).toHaveCount(0);
  expect(fontReqs).toEqual([]);
});
