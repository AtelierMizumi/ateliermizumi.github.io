import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; }); });

test('home: the clock appears on load, lasts about 3.5 s, then is gone and the menu is usable', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('.loading')).toBeVisible();
  const total = await page.evaluate(() => (window as any).__loading.total); expect(total).toBe(3500);
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 6000 });
  await page.keyboard.press('ArrowDown'); expect(await page.evaluate(() => (window as any).__menu.cur)).toBeGreaterThan(0);
});
test('other pages: about 1 s', async ({ page }) => {
  await page.goto('/journal/'); expect(await page.evaluate(() => (window as any).__loading?.total)).toBe(1000);
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 3000 });
});
test('the hands point at the real time at the end of the sweep', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(1900);
  const ang = await page.evaluate(() => { const get = (s: string) => { const m = new DOMMatrixReadOnly(getComputedStyle(document.querySelector(s)!).transform === 'none' ? undefined : undefined); void m; return parseFloat((getComputedStyle(document.querySelector(s)!) as any).rotate); }; return { m: get('.hand--m'), h: get('.hand--h') }; });
  const now = new Date(), wantM = (now.getMinutes() + now.getSeconds() / 60) * 6;
  const diff = Math.min(Math.abs(ang.m - wantM), 360 - Math.abs(ang.m - wantM)); expect(diff).toBeLessThan(8);   // within the settle + a few seconds of wall clock
});
test('a key press skips it at once (negative: without a key it is still there)', async ({ page }) => {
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
