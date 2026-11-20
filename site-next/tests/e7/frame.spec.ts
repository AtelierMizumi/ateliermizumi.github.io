import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });
const lum = (c: string) => { const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };

// The question and Back button sit bottom right; on these two scenes that corner is a light shape, so their text must be dark (>= 4.5:1 vs #F7FBFF).
for (const kind of ['lounge', 'contact']) {
  test(`${kind}: question and back button are dark on the light corner`, async ({ page }) => {
    await page.goto(`/${kind}/`);
    for (const sel of ['.scene__q', '.scene__back']) {
      const c = await page.locator(sel).evaluate((e) => getComputedStyle(e).color);
      expect((1.05) / (lum(c) + .05), `${kind} ${sel} ${c}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}
// document.scrollWidth cannot catch overflow (the scene is fixed + overflow hidden), so check real boxes at phone width.
for (const kind of ['journal', 'projects', 'portfolio', 'lounge', 'archives', 'contact']) {
  test(`${kind}: body and Back stay inside a 390px viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); await page.goto(`/${kind}/`);
    for (const sel of ['.scene__body', '[data-back]']) {
      const r = (await page.locator(sel).boundingBox())!;
      expect(r.x, `${kind} ${sel}`).toBeGreaterThanOrEqual(0); expect(r.x + r.width, `${kind} ${sel}`).toBeLessThanOrEqual(390.5);
      expect(r.y + r.height, `${kind} ${sel}`).toBeLessThanOrEqual(844.5);
    }
  });
}
test('archive plate scrolls inside itself', async ({ page }) => {
  await page.goto('/archives/');
  expect(await page.locator('.scene__body').evaluate((e) => getComputedStyle(e).overflowY)).toBe('auto');
});
test('lounge audio pause is scoped to the tracks list', async ({ page }) => {
  await page.goto('/lounge/');
  // an unrelated audio element (e.g. future E6 sound) must not be paused by leaving the lounge
  const paused = await page.evaluate(async () => { const a = document.createElement('audio'); let n = 0; a.pause = () => { n++; }; document.body.append(a); document.dispatchEvent(new Event('astro:before-swap')); return n; });
  expect(paused).toBe(0);
});
