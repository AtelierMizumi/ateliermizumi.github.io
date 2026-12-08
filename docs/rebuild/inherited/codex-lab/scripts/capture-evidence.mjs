import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { lab, post, project, serve } from '../tests/browser.mjs';

const output = resolve(lab, 'docs/evidence/visual');
await mkdir(output, { recursive: true });
const server = await serve(true);
const executablePath = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
const records = { chrome: browser.version(), captures: [], mobileVariants: [] };
const url = (path = '') => new URL(path, server.base).href;

async function ready(page, selector) {
  await page.waitForSelector(selector);
  await page.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode().catch(error => {
    if (img.currentSrc) throw error;
  }))));
  await page.evaluate(() => document.fonts.ready);
}
async function screenshot(page, name) {
  await page.screenshot({ path: resolve(output, `${name}.png`), animations: 'disabled', scale: 'device' });
}
async function readerGeometry(page) {
  await page.locator('.article-end a').focus();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  return page.evaluate(() => {
    const box = element => element.getBoundingClientRect().toJSON();
    const link = box(document.querySelector('.article-end a'));
    const dock = box(document.querySelector('.dock'));
    const play = box(document.querySelector('[data-play]'));
    return {
      width: innerWidth, dpr: devicePixelRatio, height: innerHeight,
      horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
      link, dock, play, clear: link.bottom <= dock.top || link.right <= dock.left,
      finalLinkVisible: link.y >= 0 && link.bottom <= innerHeight,
    };
  });
}

try {
  try {
    for (const width of [390, 1280]) {
      for (const avatar of ['twist', 'alicia']) {
        const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
        await context.addInitScript(avatar => {
          localStorage.setItem('midnight:avatar', avatar);
          localStorage.setItem('midnight:palette', avatar === 'twist' ? 'tide' : 'dusk');
        }, avatar);
        const page = await context.newPage();
        for (const [route, view] of [['', 'home'], [project, 'projects'], ['archives/', 'archive'], [post, 'article'], ['about/', 'about']]) {
          await page.goto(url(route));
          await ready(page, `main[data-view="${view}"]`);
          const name = `${width}-${avatar}-${view}`;
          const photo = view === 'article' ? '[data-listener]' : '[data-stage] img';
          const src = await page.locator(photo).evaluate(img => img.currentSrc);
          assert.match(src, new RegExp(`${avatar}-${avatar === 'twist' ? 'tide' : 'dusk'}-${view}`));
          await screenshot(page, name);
          records.captures.push({ width, avatar, view, name: `${name}.png`, src: new URL(src).pathname });
        }
        await context.close();
      }
    }

    const mobile = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
    for (const variant of ['seated', 'portrait']) {
      const page = await mobile.newPage();
      const began = performance.now();
      await page.goto(url(`?player=${variant}`));
      await page.getByRole('link', { name: 'Archive', exact: true }).click();
      await page.getByRole('link', { name: /window manager bằng typescript/i }).click();
      await page.waitForURL(url(post));
      const automatedPathMs = Math.round(performance.now() - began);
      await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).tap();
      const pause = page.getByRole('button', { name: 'Tạm dừng Nocturne', exact: true });
      await pause.waitFor();
      await ready(page, '.reading');
      await screenshot(page, `390-${variant}-playing`);
      const playingSrc = await page.locator('[data-listener]').evaluate(img => img.currentSrc);
      assert.match(playingSrc, variant === 'portrait' ? /listening-portrait/ : /listening-[^-\/]+\.webp/);
      const geometry = await readerGeometry(page);
      assert.ok(geometry.clear && geometry.finalLinkVisible && geometry.play.height >= 44);
      await screenshot(page, `390-${variant}-last-link`);
      await pause.tap();
      await page.getByRole('button', { name: 'Nghe Nocturne', exact: true }).waitFor();
      await page.goBack();
      await page.waitForSelector('main[data-view="archive"]');
      records.mobileVariants.push({ variant, automatedPathMs, geometry });
      await page.close();
    }
    await mobile.close();

    // Measure the transition separately with normal motion and real visual input.
    const journey = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await journey.tracing.start({ screenshots: true, snapshots: true, sources: true });
    const page = await journey.newPage();
    await page.goto(url());
    await page.waitForSelector('[data-stage][data-live] canvas', { timeout: 20000 });
    await screenshot(page, '1280-live-home');
    await page.getByRole('link', { name: 'Projects', exact: true }).click();
    await page.waitForSelector('[data-stage][data-live] canvas[data-shot="projects"]');
    await screenshot(page, '1280-live-projects');
    await page.getByRole('link', { name: /đọc bài về layout/i }).click();
    await page.waitForURL(url(post));
    const available = await page.evaluate(() => {
      const main = document.querySelector('main');
      const target = main.querySelector('summary');
      const { x, y, width, height } = target.getBoundingClientRect();
      return { mainFocused: document.activeElement === main,
        contentReceivesInput: document.elementFromPoint(x + width / 2, y + height / 2) === target,
        canvas: document.querySelectorAll('canvas').length };
    });
    assert.ok(available.mainFocused && available.contentReceivesInput);
    assert.equal(available.canvas, 0);
    await page.getByText('Mục lục', { exact: true }).click();
    assert.ok(await page.locator('details').evaluate(details => details.open));
    await page.waitForFunction(() => performance.getEntriesByName('companion:reader-transition').length > 0);
    records.transition = {
      ...available,
      duration: await page.evaluate(() => performance.getEntriesByName('companion:reader-transition').at(-1).duration),
    };
    assert.ok(records.transition.duration < 400, JSON.stringify(records.transition));
    await journey.tracing.stop({ path: resolve(lab, 'docs/evidence/companion-navigation.zip') });
    await journey.close();

    const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
    const desktopPage = await desktop.newPage();
    await desktopPage.goto(url());
    await desktopPage.waitForSelector('[data-live] canvas', { timeout: 20000 });
    records.desktopMotion = await desktopPage.evaluate(async () => {
      const firstPaint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
      const loaded = performance.getEntriesByType('resource').find(resource => resource.name.includes('character-scene-'));
      const intervals = await new Promise(resolve => {
        const times = [];
        function sample(time) {
          times.push(time);
          if (times.length === 25) resolve(times.slice(1).map((time, index) => time - times[index]));
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      const sorted = [...intervals].sort((a, b) => a - b);
      return { firstPaint, sceneFetchStart: loaded?.startTime, mode: document.querySelector('canvas').dataset.renderMode, intervals, medianMs: sorted[12], p95Ms: sorted[22] };
    });
    assert.ok(records.desktopMotion.firstPaint < records.desktopMotion.sceneFetchStart, JSON.stringify(records.desktopMotion));
    await desktop.close();

    const mobileLive = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    const mobileHome = await mobileLive.newPage();
    await mobileHome.goto(url());
    await ready(mobileHome, 'main[data-view="home"]');
    await screenshot(mobileHome, '390-home-default');
    await mobileHome.getByRole('button', { name: 'Bật 3D', exact: true }).tap();
    await mobileHome.waitForSelector('[data-live] canvas', { timeout: 20000 });
    await screenshot(mobileHome, '390-live-twist');
    await mobileHome.getByLabel('Nhân vật', { exact: true }).selectOption('alicia');
    await mobileHome.waitForSelector('[data-live] canvas', { timeout: 20000 });
    await screenshot(mobileHome, '390-live-alicia');
    await mobileLive.close();
  } finally {
    await browser.close();
  }

  const zoomContext = await chromium.launchPersistentContext('', {
    executablePath, viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce',
  });
  try {
    const settings = await zoomContext.newPage();
    await settings.goto('chrome://settings/appearance');
    await settings.getByRole('combobox', { name: 'Page zoom', exact: true }).selectOption({ label: '200%' });
    const page = await zoomContext.newPage();
    await page.goto(url(post));
    await ready(page, '.reading');
    records.zoom200 = await readerGeometry(page);
    assert.equal(records.zoom200.width, 640);
    assert.equal(records.zoom200.dpr, 2);
    assert.equal(records.zoom200.horizontalOverflow, 0);
    assert.ok(records.zoom200.clear && records.zoom200.finalLinkVisible);
    await screenshot(page, '1280-zoom-200-last-link');
  } finally {
    await zoomContext.close();
  }
  await writeFile(resolve(lab, 'docs/evidence/capture.json'), JSON.stringify(records, null, 2) + '\n');
} finally {
  await server.close();
}
