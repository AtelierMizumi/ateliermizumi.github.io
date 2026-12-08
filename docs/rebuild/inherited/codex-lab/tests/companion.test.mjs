import assert from 'node:assert/strict';
import { test } from 'node:test';
import { post, project, setup } from './browser.mjs';

test('avatar and palette follow the reader through Projects, while Back preserves audio and gallery state', async t => {
  const { page, url } = await setup(t);
  await page.goto(url());
  await page.getByLabel('Nhân vật', { exact: true }).selectOption('alicia');
  await page.getByLabel('Tông màu', { exact: true }).selectOption('dusk');
  await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('audio').paused);
  await page.evaluate(() => {
    window.startingAudio = document.querySelector('audio');
    window.audioCheckpoint = { at: performance.now(), time: window.startingAudio.currentTime };
  });
  await page.locator('.site-header').getByRole('link', { name: 'Projects', exact: true }).click();
  await page.waitForURL(url(project));
  const telemetry = page.getByRole('button', { name: 'Telemetry' });
  const before = await page.locator('[data-stage] img').getAttribute('src');
  await telemetry.focus();
  await page.keyboard.press('Space');
  assert.equal(await telemetry.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-stage] img').getAttribute('src'), before);
  assert.ok(await telemetry.evaluate(button => button === document.activeElement));
  assert.ok(await page.getByRole('img', { name: /tài nguyên/ }).isVisible());

  await page.getByRole('link', { name: /đọc bài về layout/i }).click();
  await page.waitForURL(url(post));
  await page.waitForFunction(() => document.querySelector('[data-listener]').currentSrc.includes('alicia-dusk-listening'));
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'MAIN');
  assert.ok(await page.evaluate(() => {
    const audio = document.querySelector('audio');
    const a = window.audioCheckpoint;
    const expected = (a.time + (performance.now() - a.at) / 1000) % audio.duration;
    const delta = Math.abs(expected - audio.currentTime);
    return audio === window.startingAudio && !audio.paused && Math.min(delta, audio.duration - delta) < .27;
  }));

  await page.getByRole('button', { name: 'Tạm dừng Nocturne', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-listener]').currentSrc.includes('alicia-dusk-article'));
  await page.goBack();
  await page.waitForSelector('main[data-view="projects"]');
  assert.equal(await telemetry.getAttribute('aria-pressed'), 'true');
  await page.goBack();
  await page.waitForSelector('main[data-view="home"]');
  assert.equal(await page.getByLabel('Nhân vật', { exact: true }).inputValue(), 'alicia');
  assert.equal(await page.getByLabel('Tông màu', { exact: true }).inputValue(), 'dusk');
  assert.ok(await page.locator('audio').evaluate(audio => audio === window.startingAudio && audio.paused));
});

test('Archive filters results without changing its shot or taking the focus', async t => {
  const { page, url } = await setup(t);
  await page.goto(url('archives/'));
  const before = await page.locator('[data-stage] img').getAttribute('src');
  const filter = page.getByRole('button', { name: 'TypeScript', exact: true });
  await filter.focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('[data-archive-list] li:visible').count(), 1);
  assert.equal(await page.locator('[data-count]').textContent(), '1 mục');
  assert.equal(await page.locator('[data-stage] img').getAttribute('src'), before);
  assert.ok(await filter.evaluate(button => button === document.activeElement));
});

test('a 3D session retains the canvas across showcase pages and stops drawing on the reader', async t => {
  const { page, url } = await setup(t, { reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.draws = 0;
    const extension = WebGL2RenderingContext.prototype.getExtension;
    // Exercise the real continuous WebGL loop even on a software-only CI machine.
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name === 'WEBGL_debug_renderer_info' ? null : extension.call(this, name);
    };
    for (const method of ['drawElements', 'drawArrays']) {
      const real = WebGL2RenderingContext.prototype[method];
      WebGL2RenderingContext.prototype[method] = function (...args) {
        window.draws++;
        return real.apply(this, args);
      };
    }
  });
  await page.goto(url());
  await page.waitForSelector('[data-stage][data-live] canvas[data-shot="home"]', { timeout: 16000 });
  assert.ok(await page.evaluate(() => {
    window.firstCanvas = document.querySelector('canvas');
    return window.draws > 0;
  }));
  const drawsAtHome = await page.evaluate(() => window.draws);
  await page.waitForFunction(before => window.draws > before, drawsAtHome);
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await page.waitForSelector('[data-stage][data-live] canvas[data-shot="projects"]');
  assert.ok(await page.locator('canvas').evaluate(canvas => canvas === window.firstCanvas));

  await page.getByRole('link', { name: /đọc bài về layout/i }).click();
  await page.waitForURL(url(post));
  assert.equal(await page.locator('canvas').count(), 0);
  const before = await page.evaluate(() => window.draws);
  await page.waitForTimeout(420);
  const after = await page.evaluate(() => window.draws);
  assert.equal(after, before);
  t.diagnostic(`WebGL calls entering reader: ${before} → ${after} across 420ms`);
});

test('WebGL absence and failed model loads leave a decoded poster and working links', async t => {
  for (const failure of ['context', 'model']) {
    const { page, url } = await setup(t, { reducedMotion: 'no-preference' });
    if (failure === 'context') {
      await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...options) {
          return type.startsWith('webgl') ? null : getContext.call(this, type, ...options);
        };
      });
    } else {
      await page.route('**/*.vrm', route => route.abort());
    }
    await page.goto(url());
    await page.waitForSelector('[data-stage][data-fallback]');
    assert.ok(await page.locator('[data-stage] img').evaluate(img => img.complete && img.naturalWidth > 0));
    assert.equal(await page.locator('canvas').count(), 0);
    await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).click();
    await page.getByRole('button', { name: 'Tạm dừng Nocturne', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Archive', exact: true }).click();
    await page.waitForURL(url('archives/'));
  }
});

test('a direct article uses the saved avatar and palette without importing Three or fetching a model', async t => {
  const { page, url } = await setup(t, { reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    localStorage.setItem('midnight:avatar', 'alicia');
    localStorage.setItem('midnight:palette', 'dusk');
  });
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto(url(post));
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-listener]');
    return image.currentSrc.includes('alicia-dusk-article') && image.complete;
  });
  const loaded3D = requests.filter(url => /\.vrm(?:$|\?)|three[._-]|character-scene\./i.test(url));
  assert.deepEqual(loaded3D, []);
  assert.equal(await page.locator('canvas').count(), 0);
  t.diagnostic(JSON.stringify(requests.map(url => new URL(url).pathname)));
});

test('the current route owns the visible character and Home hands it to the seated reader', async t => {
  const { page, url } = await setup(t, { viewport: { width: 390, height: 800 } });
  await page.goto(url());
  assert.ok(await page.locator('[data-stage] img').isVisible());
  assert.equal(await page.locator('[data-listener]').isVisible(), false);
  await page.getByRole('link', { name: 'Archive', exact: true }).click();
  await page.locator('main').getByRole('link', { name: /window manager bằng typescript/i }).click();
  await page.waitForURL(url(post));
  assert.equal(await page.locator('[data-stage]').count(), 0);
  assert.ok(await page.locator('[data-listener]').isVisible());
});

test('mobile Home defers the heavy scene until the reader explicitly enables 3D', async t => {
  const { page, url } = await setup(t, { viewport: { width: 390, height: 800 }, reducedMotion: 'no-preference' });
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto(url());
  const control = page.getByRole('button', { name: 'Bật 3D', exact: true });
  await control.waitFor();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('canvas').count(), 0);
  assert.ok(!requests.some(url => /\.vrm(?:$|\?)|character-scene\./i.test(url)));
  await control.click();
  await page.waitForSelector('[data-stage][data-live] canvas', { timeout: 14000 });
  assert.ok(requests.some(url => /\.vrm(?:$|\?)/i.test(url)));
  await page.getByRole('button', { name: 'Tắt 3D', exact: true }).click();
  assert.equal(await page.locator('canvas').count(), 0);
  assert.ok(await page.locator('[data-stage] img').isVisible());
});

test('returning to the loaded avatar cancels a slower avatar swap', async t => {
  const { page, url } = await setup(t, { reducedMotion: 'no-preference' });
  await page.goto(url());
  await page.waitForSelector('[data-live] canvas', { timeout: 14000 });
  await page.getByRole('button', { name: 'Dừng hiệu ứng nền' }).click();
  const stage = page.locator('[data-stage]');
  await stage.scrollIntoViewIfNeeded();
  await page.waitForTimeout(230);
  const screenshot = () => stage.screenshot({ animations: 'disabled' });
  const before = await screenshot();
  let unblock;
  const gate = new Promise(resolve => { unblock = resolve; });
  await page.route('**/Alicia*.vrm', async route => {
    await gate;
    await route.continue().catch(() => {});
  });
  const pending = page.waitForRequest('**/Alicia*.vrm');
  const selection = page.getByLabel('Nhân vật', { exact: true });
  await selection.selectOption('alicia');
  await pending;
  await selection.selectOption('twist');
  unblock();
  await page.waitForTimeout(1500);
  assert.equal(await selection.inputValue(), 'twist');
  assert.ok((await screenshot()).equals(before), 'the presented model must still be Twist');
});
