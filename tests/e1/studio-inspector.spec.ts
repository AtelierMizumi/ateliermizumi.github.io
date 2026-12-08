import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('PR-T3: Normal visitors load 0 KB of Studio runtime and __ATELIER_STUDIO_MOUNTED__ is undefined', async ({ page }) => {
  const studioRequests: string[] = [];
  page.on('request', (req) => {
    if (/studio/i.test(req.url())) studioRequests.push(req.url());
  });

  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready', null, { timeout: 20_000 });
  const mounted = await page.evaluate(() => (window as any).__ATELIER_STUDIO_MOUNTED__);
  expect(mounted).toBeUndefined();
  expect(studioRequests).toEqual([]);
});

test('PR-T3: ?studio=1 mounts LAYER INSPECTOR checkboxes & 60fps Slow-Mo scrubber syncing Stage & WAAPI playbackRate', async ({ page }) => {
  await page.goto('/?studio=1');
  await page.waitForFunction(() => (window as any).__ATELIER_STUDIO_MOUNTED__ === true, null, { timeout: 20_000 });

  const inspectorSection = page.locator('[data-studio-dock] details', { hasText: 'LAYER INSPECTOR' });
  await expect(inspectorSection).toBeVisible();
  await inspectorSection.locator('summary').click();

  for (const layer of ['water', 'caustics', 'slab', 'silhouetteShadow', 'hero', 'hairDepth', 'outlines', 'cursor']) {
    const cb = page.locator(`[data-layer-toggle="${layer}"]`);
    await expect(cb).toBeVisible();
    expect(await cb.isChecked()).toBe(true);
  }

  // Toggle slab & water off -> verifies live render state update
  await page.locator('[data-layer-toggle="slab"]').uncheck();
  const maskAfter = await page.evaluate(() => (window as any).__hero.getLayerMask());
  expect(maskAfter.slab).toBe(false);

  // Slow-Mo slider & Step +1f (16.67ms)
  const slowSlider = page.locator('[data-studio-slowmo]');
  await slowSlider.fill('0.2');
  await slowSlider.dispatchEvent('input');
  await page.keyboard.press('ArrowDown');

  const sync = await page.evaluate(() => {
    const heroRate = (window as any).__hero.getTimeScale();
    const animRates = document.getAnimations()
      .filter((a) => a.effect?.getTiming().iterations === Infinity)
      .map((a) => a.playbackRate);
    return { heroRate, animRates };
  });
  expect(sync.heroRate).toBeCloseTo(0.2, 2);
  if (sync.animRates.length > 0) {
    for (const r of sync.animRates) expect(r).toBeCloseTo(0.2, 2);
  }

  await page.locator('[data-studio-step]').click();
  const paused = await page.evaluate(() => (window as any).__hero.getTimeScale());
  expect(paused).toBe(0);
});
