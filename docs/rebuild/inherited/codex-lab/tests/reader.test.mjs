import assert from 'node:assert/strict';
import { test } from 'node:test';
import { post, setup } from './browser.mjs';

for (const width of [390, 1280]) {
  test(`the ${width}px reader can pause or collapse the companion without covering the last link`, async t => {
    const { page, url } = await setup(t, { viewport: { width, height: 800 } });
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto(url(post));
    assert.ok(await page.locator('audio').evaluate(audio => audio.paused));
    const play = page.getByRole('button', { name: 'Nghe Nocturne', exact: true });
    await play.waitFor();
    assert.ok(await page.getByRole('button', { name: 'Thu gọn nhân vật' }).isVisible());
    const target = await play.boundingBox();
    assert.ok(target.height >= 44 && target.width >= 44);

    // Start at the last article link and find Play by tabbing through the dock.
    await page.locator('.article-end a').focus();
    for (let attempt = 0; attempt < 4 && !(await play.evaluate(button => button === document.activeElement)); attempt++) {
      await page.keyboard.press('Tab');
    }
    assert.ok(await play.evaluate(button => button === document.activeElement && button.matches(':focus-visible')));
    await page.keyboard.press('Space');
    const pause = page.getByRole('button', { name: 'Tạm dừng Nocturne', exact: true });
    await pause.waitFor();
    const collapse = page.getByRole('button', { name: 'Thu gọn nhân vật' });
    await collapse.click();
    assert.ok(!(await page.locator('[data-listener]').isVisible()));
    assert.ok(await pause.isVisible());
    await pause.focus();
    await page.keyboard.press('Space');
    await play.waitFor();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const link = await page.locator('.article-end a').boundingBox();
    const dock = await page.locator('.dock').boundingBox();
    assert.ok(link.y + link.height <= dock.y || link.x + link.width <= dock.x, JSON.stringify({ link, dock }));
    assert.ok(!requests.some(url => /\.vrm(?:$|\?)|three[._-]|scene\./i.test(url)));
    assert.equal(await page.locator('canvas').count(), 0);
  });
}

test('audio errors expose retry, and a successful retry recovers the same audio element', async t => {
  const { page, url } = await setup(t);
  await page.route('**/*nocturne*.wav', route => route.abort());
  await page.goto(url(post));
  await page.getByRole('button', { name: 'Nghe Nocturne' }).click();
  const retry = page.getByRole('button', { name: 'Thử phát lại Nocturne' });
  await retry.waitFor();
  assert.ok(await page.getByRole('status').filter({ hasText: 'Không phát được nhạc' }).isVisible());
  await page.unroute('**/*nocturne*.wav');
  await retry.click();
  await page.getByRole('button', { name: 'Tạm dừng Nocturne' }).waitFor();
  await page.reload();
  await page.getByRole('button', { name: 'Nghe Nocturne' }).waitFor();
  assert.ok(await page.locator('audio').evaluate(audio => audio.paused));
});

test('UI cues and ambient controls are separate from the transport', async t => {
  const { page, url } = await setup(t, { reducedMotion: 'no-preference' });
  await page.goto(url(post));
  await page.getByRole('button', { name: 'Nghe Nocturne' }).click();
  const pause = page.getByRole('button', { name: 'Tạm dừng Nocturne' });
  await pause.waitFor();
  const sound = page.getByRole('button', { name: 'Âm thanh giao diện' });
  const ambient = page.getByRole('button', { name: 'Dừng hiệu ứng nền' });
  await sound.click();
  await ambient.click();
  assert.equal(await sound.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('button', { name: 'Bật hiệu ứng nền' }).getAttribute('aria-pressed'), 'true');
  assert.ok(await pause.isVisible());
  await pause.click();
  assert.equal(await sound.getAttribute('aria-pressed'), 'true');
});

test('a 320px reduced-motion reader exposes the native document without overflow', async t => {
  const { page, url } = await setup(t, { viewport: { width: 320, height: 650 }, javaScriptEnabled: false });
  await page.goto(url(post));
  assert.ok(await page.locator('article h1').isVisible());
  assert.equal(await page.locator('article h2').count(), 7);
  assert.equal(await page.getByRole('button', { name: 'Nghe Nocturne' }).count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('the mobile seated avatar and capsule share a bottom bar rather than floating over text', async t => {
  const { page, url } = await setup(t, { viewport: { width: 390, height: 800 } });
  await page.goto(url(post));
  await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).waitFor();
  const dock = await page.locator('.dock').boundingBox();
  const avatar = await page.locator('[data-listener]').boundingBox();
  const play = await page.locator('[data-play]').boundingBox();
  assert.equal(dock.width, 390);
  assert.ok(avatar.x + avatar.width <= play.x && avatar.y + avatar.height > play.y);
  assert.ok(dock.height < 100);
});

test('pausing a pending stream leaves a resting player with no media error', async t => {
  const { page, url } = await setup(t);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/*nocturne*.wav', async route => {
    await gate;
    await route.continue().catch(() => {});
  });
  await page.goto(url(post));
  try {
    await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).click();
    await page.getByRole('button', { name: 'Tạm dừng Nocturne', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('audio').paused);
    assert.equal(await page.getByRole('button', { name: 'Thử phát lại Nocturne' }).count(), 0);
    await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).waitFor();
  } finally {
    release();
  }
  await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0);
});
