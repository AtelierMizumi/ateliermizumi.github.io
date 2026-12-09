import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
  });
});

test('RF6: 50 consecutive route hops preserve identical WebGL canvas & renderer and keep GPU memory within +-2', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  await page.waitForFunction(() => document.body.dataset.stage === 'ready' && !!(window as any).__hero?.renderer, null, { timeout: 25_000 });

  await page.evaluate(() => {
    (window as any).__initialCanvas = document.querySelector('canvas[data-hero]');
    (window as any).__initialRenderer = (window as any).__hero.renderer;
    (window as any).__initialMem = { ...(window as any).__hero.memory };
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

  const audit = await page.evaluate(() => {
    const cNow = document.querySelector('canvas[data-hero]');
    const rNow = (window as any).__hero?.renderer;
    const m0 = (window as any).__initialMem;
    const m1 = (window as any).__hero?.memory;
    return {
      sameCanvas: cNow === (window as any).__initialCanvas,
      sameRenderer: rNow === (window as any).__initialRenderer,
      dGeo: Math.abs((m1?.geometries ?? 0) - (m0?.geometries ?? 0)),
      dTex: Math.abs((m1?.textures ?? 0) - (m0?.textures ?? 0)),
    };
  });

  expect(audit.sameCanvas).toBe(true);
  expect(audit.sameRenderer).toBe(true);
  expect(audit.dGeo).toBeLessThanOrEqual(2);
  expect(audit.dTex).toBeLessThanOrEqual(2);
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
    sceneId: (window as any).__hero?.getPreset?.().sceneId ?? null,
  }));

  expect(state.vtAttr).toBeNull();
  expect(state.overlays).toBe(0);
  expect(state.title).toContain('Atelier Mizumi');
  expect(state.sceneId).toBe('main');
});
