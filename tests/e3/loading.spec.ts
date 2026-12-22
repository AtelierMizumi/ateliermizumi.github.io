import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { navigator.getGamepads = () => []; });
});

/** Makoto is cross-origin: block it so the clock waits on readiness, and release it on demand. */
const blockMakoto = (page: Page) => page.route('**/p3r-menu.minhthuan.dev/**', (r) => r.abort());
const signalMakotoReady = (page: Page) => page.evaluate(() => window.dispatchEvent(new CustomEvent('atelier:makoto-ready')));

test('home: the clock lasts 6 s and opens once Makoto is ready, after the minimum hold', async ({ page }) => {
  await blockMakoto(page);
  await page.goto('/'); await expect(page.locator('.loading')).toBeVisible();
  const total = await page.evaluate(() => (window as any).__loading.total); expect(total).toBe(6000);
  await page.waitForTimeout(1000); await signalMakotoReady(page);
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 8000 });
  await page.keyboard.press('ArrowDown'); expect(await page.evaluate(() => (window as any).__menu.cur)).toBeGreaterThan(0);
});

test('home: while Makoto is still booting the clock keeps running past its 6 s and does not open', async ({ page }) => {
  await blockMakoto(page);
  await page.goto('/'); await page.waitForTimeout(6500);
  await expect(page.locator('.loading')).toHaveCount(1);
  await signalMakotoReady(page);
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 4000 });
});

test('home: a Makoto that never boots still opens at the 12 s cap (no hang)', async ({ page }) => {
  test.setTimeout(40_000);
  await blockMakoto(page);
  await page.goto('/'); await expect(page.locator('.loading')).toBeVisible();
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 20_000 });
});

test('the second hand steps on the clock while it waits (it keeps moving, never runs backwards)', async ({ page }) => {
  await blockMakoto(page);
  await page.goto('/'); await page.waitForTimeout(3600);
  const samples: number[] = [];
  for (let i = 0; i < 24; i++) {
    samples.push(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.loading .hand--s')!).rotate)));
    await page.waitForTimeout(100);
  }
  expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThanOrEqual(6);
  expect(Math.max(...samples) - Math.min(...samples)).toBeLessThan(90);
});

test('other pages: about 3 s on first load, and it waits for Makoto too', async ({ page }) => {
  await blockMakoto(page);
  await page.goto('/journal/'); expect(await page.evaluate(() => (window as any).__loading?.total)).toBe(3000);
  await page.waitForTimeout(2600); await expect(page.locator('.loading')).toHaveCount(1);
  await signalMakotoReady(page);
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 4000 });
});

test('the hands point at the real time at the end of the sweep', async ({ page }) => {
  await blockMakoto(page);
  await page.goto('/'); await page.waitForTimeout(3300);
  const ang = await page.evaluate(() => ({
    m: parseFloat(getComputedStyle(document.querySelector('.hand--m')!).rotate),
    h: parseFloat(getComputedStyle(document.querySelector('.hand--h')!).rotate),
  }));
  const now = new Date(), wantM = (now.getMinutes() + now.getSeconds() / 60) * 6;
  const diff = Math.min(Math.abs(ang.m - wantM), 360 - Math.abs(ang.m - wantM)); expect(diff).toBeLessThan(8);
});

test('a key press skips it at once (negative: without a key it is still there)', async ({ page }) => {
  await blockMakoto(page);
  await page.goto('/'); await page.waitForTimeout(500); await expect(page.locator('.loading')).toHaveCount(1);
  await page.keyboard.press('Space'); await expect(page.locator('.loading')).toHaveCount(0);
});

test('client navigation does not replay it; the replay button does', async ({ page }) => {
  await page.goto('/'); await page.keyboard.press('Space'); await expect(page.locator('.loading')).toHaveCount(0);
  await page.keyboard.press('Enter'); await page.waitForURL(/journal/); await page.waitForTimeout(300); await expect(page.locator('.loading')).toHaveCount(0);
  await page.goBack(); await page.waitForTimeout(700); await expect(page.locator('.loading')).toHaveCount(0);
  await page.click('[data-replay]'); await expect(page.locator('.loading')).toHaveCount(1);
});

test('reduced motion: no loading screen', async ({ browser }) => {
  const c = await browser.newContext({ reducedMotion: 'reduce' }); const p = await c.newPage(); await p.goto('/'); await p.waitForTimeout(500); await expect(p.locator('.loading')).toHaveCount(0); await c.close();
});
