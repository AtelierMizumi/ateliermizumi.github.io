import { test, expect } from '@playwright/test';
const ROUTES = ['/', '/projects/', '/lounge/', '/posts/a/', '/archives/'];

test('stage survives 40 client-side navigations without leaking WebGL contexts', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (/WebGL|context/i.test(m.text()) && m.type() !== 'log') errors.push(m.text()); });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__stageCount === 1 && document.querySelectorAll('#stage-host canvas').length === 1, null, { timeout: 15000 });
  await page.evaluate(() => { (window as any).__canvas0 = document.querySelector('#stage-host canvas'); });
  for (let i = 0; i < 40; i++) {
    const next = ROUTES[(i + 1) % ROUTES.length];
    await page.click(`a[data-route="${next}"]`);
    await page.waitForURL('**' + next);
    await page.waitForFunction(() => (window as any).__stageCount === 1 && document.querySelectorAll('#stage-host canvas').length === 1, null, { timeout: 8000 });
  }
  const s = await page.evaluate(() => ({ count: (window as any).__stageCount, alive: (window as any).__stage?.contextAlive }));
  const dom = await page.evaluate(() => ({
    sameCanvas: document.querySelector('#stage-host canvas') === (window as any).__canvas0,
    connected: ((window as any).__canvas0 as HTMLElement).isConnected,
    canvases: document.querySelectorAll('canvas').length,
  }));
  expect(dom.canvases).toBe(1);
  if (test.info().project.name === 'persist') {
    expect(dom.sameCanvas).toBe(true);   // the very same canvas element survived every swap
    expect(dom.connected).toBe(true);
  } else {
    expect(dom.sameCanvas).toBe(false);  // fallback: rebuilt each time
  }
  expect(s.count).toBe(1);
  expect(s.alive).toBe(true);
  expect(errors).toEqual([]);
});

test('fast navigation (no waiting for the stage) leaves exactly one stage and one canvas', async ({ page }) => {
  await page.goto('/');
  const routes = ['/projects/', '/lounge/', '/posts/a/', '/archives/', '/'];
  for (let i = 0; i < 40; i++) {
    const r = routes[i % 5];
    await page.click(`a[data-route="${r}"]`);
    await page.waitForURL((u) => u.pathname === r);
    await page.waitForTimeout(30); // far shorter than the idle callback + chunk fetch
  }
  await page.waitForFunction(() => document.querySelectorAll('#stage-host canvas').length === 1, null, { timeout: 8000 });
  await page.waitForTimeout(1500); // let any late idle mounts fire
  const s = await page.evaluate(() => ({ count: (window as any).__stageCount, canvases: document.querySelectorAll('canvas').length }));
  expect(s.count).toBe(1);
  expect(s.canvases).toBe(1);
});
