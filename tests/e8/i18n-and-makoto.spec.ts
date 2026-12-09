import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('i18n: switches VI/EN/JA across menu, post count, reload persistence, and /projects/', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => !!(window as any).__menu);

  await page.locator('[data-lang-btn="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-post-count]')).toHaveText('11 posts');
  await expect(page.locator('[data-q]')).toHaveText('What would you like to read?');

  await page.reload();
  await page.waitForFunction(() => !!(window as any).__menu);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-lang-btn="en"]')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('[data-lang-btn="ja"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-post-count]')).toHaveText('11件');

  await page.goto('/projects/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-project-blurb="mizu-l2d"]')).toContainText('Live2D');
});

test('i18n: ?lang=ja query parameter resolves Japanese immediately', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/?lang=ja');
  await page.waitForFunction(() => !!(window as any).__menu);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-post-count]')).toHaveText('11件');
});

test('Makoto 3D stage attaches real p3r-menu ?embed=hero iframe and respects ?stage=astrolabe fallback', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready');

  const frame = page.locator('#atelier-stage-host iframe[data-makoto-frame]');
  await expect(frame).toHaveCount(1);
  await page.waitForFunction(() => {
    const el = document.querySelector<HTMLIFrameElement>('iframe[data-makoto-frame]');
    return el?.getAttribute('src') === 'https://p3r-menu.minhthuan.dev/?embed=hero' && !el.hidden;
  }, null, { timeout: 5_000 });

  await page.goto('/?stage=astrolabe');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready');
  await expect(page.locator('#atelier-stage-host iframe[data-makoto-frame]')).toBeHidden();
});
