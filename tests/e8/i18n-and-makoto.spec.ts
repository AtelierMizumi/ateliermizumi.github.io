import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Counted from the content folder, so publishing a post does not break these tests.
const POSTS_DIR = new URL('../../src/content/posts/', import.meta.url);
const PUBLISHED = readdirSync(POSTS_DIR)
  .filter((f) => /\.mdx?$/.test(f))
  .filter((f) => !/^draft:\s*true\s*$/m.test(readFileSync(new URL(f, POSTS_DIR), 'utf8').split(/^---\s*$/m)[1] ?? '')).length;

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
  await expect(page.locator('[data-post-count]')).toHaveText(`${PUBLISHED} posts`);
  await expect(page.locator('[data-q]')).toHaveText('What would you like to read?');

  await page.reload();
  await page.waitForFunction(() => !!(window as any).__menu);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-lang-btn="en"]')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('[data-lang-btn="ja"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-post-count]')).toHaveText(`${PUBLISHED}件`);

  await page.goto('/projects/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-project-blurb="mizu-l2d"]')).toContainText('Live2D');
});

test('i18n: ?lang=ja query parameter resolves Japanese immediately', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/?lang=ja');
  await page.waitForFunction(() => !!(window as any).__menu);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('[data-post-count]')).toHaveText(`${PUBLISHED}件`);
});

test('Makoto 3D stage attaches real p3r-menu ?embed=hero iframe', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready');

  const frame = page.locator('#atelier-stage-host iframe[data-makoto-frame]');
  await expect(frame).toHaveCount(1);
  await page.waitForFunction(() => {
    const el = document.querySelector<HTMLIFrameElement>('iframe[data-makoto-frame]');
    return el?.getAttribute('src') === 'https://p3r-menu.minhthuan.dev/?embed=hero' && !el.hidden;
  }, null, { timeout: 5_000 });
});
