import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { lab, serve } from '../tests/browser.mjs';

const server = await serve(false);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable',
  args: ['--enable-unsafe-swiftshader'],
});
const output = resolve(lab, 'docs/evidence/raw-posters');
await mkdir(output, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 440, height: 520 } });
  const issues = [];
  page.on('console', entry => { if (entry.type() === 'error') issues.push(entry.text()); });
  page.on('pageerror', error => issues.push(error.message));
  async function capture(avatar, palette, shot, extra = {}, name = shot) {
    const url = new URL('../portrait.html', server.base);
    url.search = new URLSearchParams({ avatar, palette, shot, ...extra });
    await page.goto(url.toString());
    await page.waitForSelector('canvas[data-ready]', { timeout: 15000 });
    if (issues.length) throw new Error(issues.join('\n'));
    await page.locator('canvas').screenshot({ path: resolve(output, `${avatar}-${palette}-${name}.png`), omitBackground: true });
  }
  if (!process.argv.includes('--water-only')) {
    for (const avatar of ['twist', 'alicia']) {
      for (const palette of ['tide', 'dusk']) {
        for (const shot of ['home', 'projects', 'archive', 'article', 'about']) {
          await capture(avatar, palette, shot, { pose: 'rest' });
        }
        await capture(avatar, palette, 'article', { pose: 'listen' }, 'listening');
      }
    }
  }
  await capture('twist', 'tide', 'projects', { phase: '0', water: 'off' }, 'tint-only');
  for (let index = 0; index < 12; index++) {
    await capture('twist', 'tide', 'projects', { phase: String(2 * Math.PI * index / 12) }, `water-${index}`);
  }
} finally {
  await browser.close();
  await server.close();
}
