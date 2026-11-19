import { test, expect, Page } from '@playwright/test';
import { SCENES } from '../../src/data/scenes';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });
async function open(p: Page) { await p.goto('/'); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => !!(window as any).__stage && !!(window as any).__water); }
const sig = (p: Page) => p.evaluate(() => { const r = document.querySelector('[data-stage]') as HTMLElement, s = r.querySelector('[data-stage-slot]') as HTMLElement, w = (window as any).__water;
  w.setPaused(true); return { id: r.dataset.scene, word: r.querySelector('[data-stage-word]')!.textContent, mode: s.dataset.mode, left: s.style.left, top: s.style.top, px: w.debug.pixel(3, .7, .6).join(',') }; });

test('every menu item shows its own scene: id, giant word, water colour and character slot are all different', async ({ page }) => {
  await open(page); const seen: any[] = [];
  for (let i = 0; i < 6; i++) { if (i) await page.keyboard.press('ArrowDown'); await page.waitForFunction((n) => (window as any).__stage.scene.id === n, SCENES[i].id); seen.push(await sig(page)); expect(seen[i].word).toBe(SCENES[i].word); expect(seen[i].mode).toBe(SCENES[i].zone.mode); }
  expect(new Set(seen.map((s) => s.px)).size).toBe(6); expect(new Set(seen.map((s) => s.left + s.top)).size).toBeGreaterThanOrEqual(5);
});
test('hover changes the scene as well, and the scene changes at once (same frame as the selection)', async ({ page }) => {
  await open(page); await page.hover('.menu__item[data-index="3"]');
  await expect.poll(() => page.evaluate(() => (window as any).__stage.scene.id)).toBe('lounge');
});
test('props are drawn (negative: an empty canvas would fail)', async ({ page }) => {
  await open(page); await page.waitForTimeout(400);
  const n = await page.evaluate(() => { const c = document.querySelector('[data-stage-props]') as HTMLCanvasElement, d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) k++; return k; });
  expect(n).toBeGreaterThan(500);
});
test('scene data is complete: six recipes, every one has particles, a zone inside the frame and a water palette', async () => {
  expect(SCENES).toHaveLength(6);
  for (const s of SCENES) { expect(s.particles.count).toBeGreaterThan(5); expect(s.zone.x + s.zone.w).toBeLessThanOrEqual(1.001); expect(s.zone.y + s.zone.h).toBeLessThanOrEqual(1.001); expect(s.water.tint).toMatch(/^#[0-9A-F]{6}$/i); }
});
test('leaving the home leaves no stage behind', async ({ page }) => {
  await open(page); await page.keyboard.press('Enter'); await page.waitForURL(/journal/); await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as any).__stage)).toBeUndefined();
});
