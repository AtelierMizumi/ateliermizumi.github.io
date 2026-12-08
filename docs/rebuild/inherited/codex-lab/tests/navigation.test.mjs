import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { lab, post, project, setup } from './browser.mjs';

test('normal links preserve the live playhead through the eight-second loop', async t => {
  const { page, url } = await setup(t);
  await page.goto(url());
  const audio = page.locator('audio');
  await page.getByRole('button', { name: /nghe nocturne|phát/i }).first().click();
  await page.waitForFunction(() => {
    const audio = document.querySelector('audio');
    return !audio.paused && audio.buffered.length > 0 &&
      audio.buffered.end(0) >= audio.duration - .05;
  });
  const before = await page.evaluate(async () => {
    const audio = document.querySelector('audio');
    const seeked = new Promise(resolve => audio.addEventListener('seeked', resolve, { once: true }));
    audio.currentTime = 7.2;
    await seeked;
    window.firstAudio = audio;
    window.mediaEvents = [];
    for (const event of ['loadstart', 'emptied', 'seeking']) {
      audio.addEventListener(event, () => window.mediaEvents.push(event));
    }
    return { time: audio.currentTime, wall: performance.now(), duration: audio.duration };
  });
  assert.ok(before.time > 7 && before.time < before.duration, 'the checkpoint is just before the loop');
  const archive = page.locator('header').getByRole('link', { name: 'Archive', exact: true });
  await archive.click();
  await page.waitForFunction(() => location.hash === '#archive' || location.pathname.endsWith('/archives/'));
  assert.equal(page.url(), url('archives/'), 'Archive uses a real URL');
  const article = page.locator('main').getByRole('link', { name: /window manager bằng typescript/i });
  await article.click();
  await page.waitForURL(url(post));
  await page.waitForFunction(() => document.querySelector('audio').currentTime < 2);
  const after = await audio.evaluate(audio => ({
    same: audio === window.firstAudio, paused: audio.paused,
    time: audio.currentTime, wall: performance.now(), events: window.mediaEvents,
  }));
  assert.ok(after.same);
  assert.equal(after.paused, false);
  assert.equal(before.duration, 8);
  const expected = (before.time + (after.wall - before.wall) / 1000) % before.duration;
  const delta = Math.abs(after.time - expected);
  assert.ok(Math.min(delta, before.duration - delta) < 0.26, JSON.stringify({ before, after, expected }));
  assert.ok(!after.events.some(event => event === 'loadstart' || event === 'emptied'));
  assert.ok(after.time < 2 && expected < before.time, 'the playback crossed the loop boundary');
  assert.equal(after.events.filter(event => event === 'seeking').length, 1);
  t.diagnostic(JSON.stringify({ before, after, expected }));
});

test('Back restores the activating link and Archive scroll while audio stays paused', async t => {
  const { page, url } = await setup(t);
  await page.goto(url());
  await page.locator('header').getByRole('link', { name: 'Archive', exact: true }).click();
  await page.waitForURL(url('archives/'));
  await page.locator('main').evaluate(main => {
    const spacer = document.createElement('div');
    spacer.style.height = '1100px';
    main.querySelector('[data-archive-list]').before(spacer);
  });
  const article = page.locator('main').getByRole('link', { name: /window manager bằng typescript/i });
  await article.scrollIntoViewIfNeeded();
  await article.focus();
  const scroll = await page.evaluate(() => scrollY);
  assert.ok(scroll > 0);
  await article.click();
  await page.waitForURL(url(post));
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'MAIN');
  const play = page.locator('[data-play]');
  await play.click();
  await page.waitForFunction(() => !document.querySelector('audio').paused);
  await play.click();
  const pausedAt = await page.locator('audio').evaluate(a => a.currentTime);
  await page.goBack();
  await page.waitForSelector('main[data-view="archive"]');
  assert.equal(page.url(), url('archives/'));
  assert.equal(await page.evaluate(() => document.activeElement.href), url(post));
  assert.equal(await page.evaluate(() => scrollY), scroll);
  assert.deepEqual(await page.locator('audio').evaluate(a => [a.paused, a.currentTime]), [true, pausedAt]);
  await page.goForward();
  await page.waitForSelector('main[data-view="article"]');
});

test('last activated link wins when an earlier fetch is still in flight', async t => {
  const { page, url } = await setup(t);
  await page.goto(url());
  const archive = page.locator('header').getByRole('link', { name: 'Archive', exact: true });
  assert.equal(await archive.evaluate(link => link.href), url('archives/'));
  await page.route(url('archives/'), async route => {
    await new Promise(done => setTimeout(done, 350));
    await route.continue().catch(() => {});
  });
  const firstRequest = page.waitForRequest(url('archives/'));
  await archive.click();
  await firstRequest;
  await page.locator('header').getByRole('link', { name: 'Projects', exact: true }).click();
  await page.waitForURL(url(project));
  await page.waitForTimeout(400);
  assert.equal(page.url(), url(project));
  assert.equal(await page.locator('main h1').textContent(), 'mizu-l2d');
  assert.equal(await page.title(), 'mizu-l2d · Midnight Atelier');
});

test('the real post is independently readable with the original metadata, tables and code', async t => {
  const { page, url } = await setup(t, { javaScriptEnabled: false });
  const response = await page.goto(url(post));
  assert.equal(response.status(), 200);
  assert.equal(await page.locator('main article h2').count(), 7);
  const source = await readFile(resolve(lab, 'content/window-manager.md'), 'utf8');
  assert.deepEqual(await page.locator('article h2').allTextContents(), [...source.matchAll(/^## (.+)$/gm)].map(match => match[1]));
  assert.deepEqual(await page.locator('article pre code').allTextContents(), [...source.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].map(match => match[1]));
  const expectedRows = [...source.replace(/^```[^\n]*\n[\s\S]*?^```/gm, "").matchAll(/^\|(.+)\|$/gm)]
    .map(match => match[1].split('|').map(cell => cell.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  const renderedRows = await page.locator('article table tr').evaluateAll(rows =>
    rows.map(row => [...row.cells].map(cell => cell.textContent)));
  assert.deepEqual(renderedRows, expectedRows.map(row => row.map(cell => cell.replaceAll('`', ''))));
  assert.equal(await page.locator('time').getAttribute('datetime'), '2026-11-10');
  assert.equal(await page.locator('meta[name="authoring-revision"]').getAttribute('content'), 'be164eebab91ed53ef0a0ccfb0489bbc42677e73');
});

test('a failed fragment fetch falls back to a full document navigation', async t => {
  const { page, url } = await setup(t);
  await page.goto(url());
  await page.evaluate(() => { window.initialDocument = true; });
  await page.route(url(project), route =>
    route.request().resourceType() === 'fetch' ? route.abort() : route.continue());
  await page.locator('.site-header').getByRole('link', { name: 'Projects', exact: true }).click();
  await page.waitForURL(url(project));
  assert.equal(await page.title(), 'mizu-l2d · Midnight Atelier');
  assert.equal(await page.evaluate(() => window.initialDocument), undefined);
});

test('a modified click opens a new tab and leaves the current document intact', async t => {
  const { page, url } = await setup(t);
  await page.goto(url());
  const opening = page.context().waitForEvent('page');
  await page.locator('.site-header').getByRole('link', { name: 'Archive', exact: true }).click({
    modifiers: ['Control'],
  });
  const tab = await opening;
  await tab.waitForURL(url('archives/'));
  assert.equal(page.url(), url());
});
