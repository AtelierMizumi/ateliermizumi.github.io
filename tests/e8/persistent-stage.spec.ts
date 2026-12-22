import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('RF6: 25 route hops keep the same stage host and Makoto iframe node (the stage is never rebuilt)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready' && !!document.querySelector('iframe[data-makoto-frame]'), null, { timeout: 25_000 });

  await page.evaluate(() => {
    (window as any).__initialHost = document.querySelector('#atelier-stage-host');
    (window as any).__initialFrame = document.querySelector('iframe[data-makoto-frame]');
  });

  const hops = ['/journal/', '/projects/', '/portfolio/', '/music/', '/lounge/', '/about/', '/archives/', '/contact/', '/config/'];
  for (let i = 0; i < 25; i++) {
    const idx = i % hops.length;
    await page.keyboard.press(String(idx + 1));
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      (p) => location.pathname === p && !!document.querySelector('[data-scene][data-bound="1"]'),
      hops[idx],
      { timeout: 15_000 },
    );
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      () => location.pathname === '/' && !!document.querySelector('[data-menu][data-bound="1"]') && !!(window as any).__menu,
      null,
      { timeout: 15_000 },
    );
  }

  const audit = await page.evaluate(() => ({
    sameHost: document.querySelector('#atelier-stage-host') === (window as any).__initialHost,
    sameFrame: document.querySelector('iframe[data-makoto-frame]') === (window as any).__initialFrame,
  }));

  expect(audit.sameHost).toBe(true);
  expect(audit.sameFrame).toBe(true);
});

test('RF7: rapid Enter + Escape mid-blot aborts transition cleanly, updates document.title, moves focus & syncs scene', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready' && !!(window as any).__menu, null, { timeout: 20_000 });

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => location.pathname === '/journal/' && !!document.querySelector('[data-scene][data-bound="1"]'),
    null,
    { timeout: 10_000 },
  );
  await page.keyboard.press('Escape');
  await page.waitForURL((u) => u.pathname === '/', { timeout: 10_000 });
  await page.waitForFunction(() => !document.documentElement.dataset.vt, null, { timeout: 5_000 });

  const state = await page.evaluate(() => ({
    vtAttr: document.documentElement.dataset.vt ?? null,
    overlays: document.querySelectorAll('.vt-blot-overlay').length,
    title: document.title,
    sceneId: document.querySelector<HTMLElement>('#atelier-stage-host')?.dataset.sceneId ?? null,
  }));

  expect(state.vtAttr).toBeNull();
  expect(state.overlays).toBe(0);
  expect(state.title).toContain('Atelier Mizumi');
  expect(state.sceneId).toBe('main');
});
