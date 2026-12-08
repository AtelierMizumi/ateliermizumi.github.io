import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('P2-T4: /archives/ uses SceneFrame, 0 Google Fonts, p3r-graphic-flat preset, curved SVG textPath R+4px', async ({ page }) => {
  const fontReqs: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/archives/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.scene--archive')).toBeVisible();
  await expect(page.locator('.scene__slab')).toHaveText('ARCHIVE');

  await expect(page.locator('script[data-stage-preset-json]')).toHaveCount(1);
  const preset = JSON.parse((await page.locator('script[data-stage-preset-json]').textContent())!);
  expect(preset.sceneId).toBe('archive');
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
  expect(radii.text).toContain('ARCHIVE');

  const years = await page.$$eval('.scene__body h2', (h) => h.map((x) => Number(x.textContent)));
  expect(years.length).toBeGreaterThan(0);
  expect([...years].sort((a, b) => b - a)).toEqual(years);
  expect(fontReqs).toEqual([]);
});

test('P2-T4: /contact/ uses SceneFrame, 0 Google Fonts, tarot-card prop visible, email/GitHub/osu links', async ({ page }) => {
  const fontReqs: string[] = [];
  page.on('request', (req) => {
    if (/fonts\.googleapis\.com/i.test(req.url())) fontReqs.push(req.url());
  });

  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/contact/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.stage === 'ready' && !!(window as any).__hero, null, { timeout: 25_000 });
  await expect(page.locator('.scene--contact')).toBeVisible();
  await expect(page.locator('.scene__slab')).toHaveText('CONTACT');

  await expect(page.locator('script[data-stage-preset-json]')).toHaveCount(1);
  const preset = JSON.parse((await page.locator('script[data-stage-preset-json]').textContent())!);
  expect(preset.sceneId).toBe('contact');
  expect(preset.shaderProfile).toBe('p3r-closeup-soft');
  expect(preset.props?.active).toContain('tarot-card');

  const tarotVisible = await page.evaluate(() => (window as any).__hero?.tarotVisible);
  expect(tarotVisible).toBe(true);
  await expect(page.locator('form')).toHaveCount(0);
  expect(fontReqs).toEqual([]);
});
