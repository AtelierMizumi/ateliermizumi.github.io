import { test, expect } from '@playwright/test';

test('intro animation does not replay after the first visit', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'intro' && a.playState === 'running').length > 0);
  await page.waitForFunction(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'intro' && a.playState === 'running').length === 0);
  await page.click('a[data-route="/projects/"]');
  await page.waitForURL('**/projects/');
  await page.click('a[data-route="/"]');
  await page.waitForURL((u) => u.pathname === '/');
  const running = await page.evaluate(() =>
    document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'intro' && a.playState === 'running').length);
  expect(running).toBe(0);
});

test('audio keeps identity and position across routes; Back after pause stays paused', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { (document.querySelector('audio') as any).dataset.mark = 'm1'; });
  await page.click('#play');
  await page.waitForFunction(() => (document.querySelector('audio') as HTMLAudioElement).currentTime > 0.3);
  const t1 = await page.evaluate(() => (document.querySelector('audio') as HTMLAudioElement).currentTime);
  for (const r of ['/projects/', '/lounge/', '/posts/a/']) {
    await page.click(`a[data-route="${r}"]`); await page.waitForURL('**' + r);
  }
  const s = await page.evaluate(() => {
    const a = document.querySelector('audio') as HTMLAudioElement;
    return { mark: a.dataset.mark, t: a.currentTime, paused: a.paused };
  });
  expect(s.mark).toBe('m1');
  expect(s.t).toBeGreaterThan(t1);
  expect(s.paused).toBe(false);
  await page.click('#pause');
  await page.goBack();
  await page.waitForURL('**/lounge/');
  expect(await page.evaluate(() => (document.querySelector('audio') as HTMLAudioElement).paused)).toBe(true);
});

test('article page requests no three.js chunk before the load event', async ({ page }) => {
  const reqs: string[] = [];
  page.on('request', (r) => reqs.push(r.url()));
  const loaded = page.waitForEvent('load');
  await page.goto('/posts/a/');
  await loaded;
  const beforeLoad = reqs.filter((u) => /three|stage/i.test(u));
  expect(beforeLoad).toEqual([]);
});
