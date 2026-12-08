// Captures a screen transition frame by frame: triggers it, pauses every animation (including the ::view-transition-new(root) ones) and scrubs them.
// Usage: node scripts/capture-transition.mjs <outDir> forward|back [W H]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const [out, mode, W = '960', H = '540'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '4426', '--bind', '127.0.0.1', '-d', 'dist'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: +H } });
await page.goto('http://127.0.0.1:4426/', { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
if (mode === 'back') { await page.keyboard.press('Enter'); await page.waitForURL('**/journal/'); await page.waitForTimeout(1200); }
await page.screenshot({ path: `${out}/f00_before.png` });
await page.keyboard.press(mode === 'back' ? 'Escape' : 'Enter');
await page.waitForFunction(() => document.getAnimations().some((a) => (a.effect)?.pseudoElement?.includes('view-transition')), null, { timeout: 3000 });
await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
const info = await page.evaluate(() => document.getAnimations().map((a) => ({ pe: a.effect.pseudoElement, dur: a.effect.getTiming().duration, kf: a.effect.getKeyframes().length })));
console.log(JSON.stringify(info));
for (let k = 0; k < 16; k++) {
  const t = 33 * k + 16;
  await page.evaluate((t) => document.getAnimations().forEach((a) => { try { a.currentTime = t; } catch {} }), t);
  await page.waitForTimeout(40);
  await page.screenshot({ path: `${out}/f${String(k + 1).padStart(2, '0')}_t${t}.png` });
}
await browser.close(); srv.kill();
