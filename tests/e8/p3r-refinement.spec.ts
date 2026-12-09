import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('Makoto stage fits flush to bottom edge and switches poses across routes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoReady === '1',
    null,
    { timeout: 25_000 },
  );

  const frameBox = await page.locator('iframe[data-makoto-frame]').boundingBox();
  expect(frameBox).not.toBeNull();
  expect(Math.abs(frameBox!.y + frameBox!.height - 810)).toBeLessThanOrEqual(1);

  await page.waitForFunction(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoScene === 'main',
    null,
    { timeout: 10_000 },
  );
  const mainAnim = await page.evaluate(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoAnim ?? '',
  );
  expect(mainAnim).toContain('CampTop');

  await page.goto('/music/');
  await page.waitForFunction(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoScene === 'music',
    null,
    { timeout: 10_000 },
  );
  const musicAnim = await page.evaluate(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoAnim ?? '',
  );
  expect(musicAnim).toContain('SYSTEMCONFIGBGM');

  await page.goto('/posts/atelier6k-chiec-keypad-dau-tien/');
  await page.waitForFunction(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoScene === 'post',
    null,
    { timeout: 10_000 },
  );
  const postAnim = await page.evaluate(
    () => document.querySelector('#atelier-stage-host')?.dataset.makotoAnim ?? '',
  );
  expect(postAnim).toContain('CommuList');
});

test('Smart Right-Click navigates Back on neutral background while preserving native context menu on code blocks', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/posts/atelier6k-chiec-keypad-dau-tien/', { waitUntil: 'domcontentloaded' });

  // Preserves context menu on code element if present or prose selection
  await page.evaluate(() => {
    const h = document.querySelector('.post__title');
    if (h) {
      const range = document.createRange();
      range.selectNodeContents(h);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  });
  await page.locator('.post__title').click({ button: 'right' });
  await page.waitForTimeout(150);
  expect(new URL(page.url()).pathname).toBe('/posts/atelier6k-chiec-keypad-dau-tien/');

  // Clear selection and right-click neutral corner -> Smart Back to /journal/
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  await page.mouse.click(1200, 500, { button: 'right' });
  await page.waitForURL((u) => u.pathname === '/journal/', { timeout: 10_000 });

  // Right-click on /journal/ -> Smart Back to /
  await page.mouse.click(1200, 500, { button: 'right' });
  await page.waitForURL((u) => u.pathname === '/', { timeout: 10_000 });
});

test('Clickable P3R KeyHelp works on home and translates across VI/EN/JA', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => !!(window as any).__menu);

  const selectBtn = page.locator('[data-prompts] [data-kh-action="select"]');
  const openBtn = page.locator('[data-prompts] [data-kh-action="open"]');
  await expect(selectBtn).toBeVisible();
  await expect(openBtn).toBeVisible();

  await selectBtn.click();
  expect(await page.evaluate(() => (window as any).__menu.cur)).toBe(1);

  await page.locator('[data-lang-btn="en"]').click();
  await expect(selectBtn.locator('.p3r-keyhelp__label')).toHaveText('Select');
  await expect(openBtn.locator('.p3r-keyhelp__label')).toHaveText('Open');

  await openBtn.click();
  await page.waitForURL((u) => u.pathname === '/projects/', { timeout: 10_000 });
});

test('Reading Mode renders 2-column TOC sidebar alongside prose article and series links', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/posts/atelier6k-chiec-keypad-dau-tien/', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('.scene--journal.scene--wide.scene--post')).toBeVisible();
  await expect(page.locator('[data-post-rail]')).toBeVisible();
  const tocItems = page.locator('[data-post-toc] a');
  expect(await tocItems.count()).toBeGreaterThanOrEqual(2);
});
