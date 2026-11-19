// Captures the home menu selection change frame by frame: triggers one change, pauses every animation, then scrubs
// document.getAnimations() to t = 16, 49, 82 ... ms (centres of 30 fps frames) and screenshots the menu.
// Usage: node scripts/capture-selection.mjs <outDir> [from=0] [to=1]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const out = process.argv[2], from = +(process.argv[3] ?? 0), to = +(process.argv[4] ?? 1);
mkdirSync(out, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '4420', '--bind', '127.0.0.1', '-d', 'dist'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', args: ['--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.goto('http://127.0.0.1:4420/', { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(600);
// move the selection to `from` without animation, then trigger one change with the keyboard
for (let i = 0; i < from; i++) await page.keyboard.press('ArrowDown');
await page.waitForTimeout(1200);
const clip = { x: Math.round(960 * .58), y: Math.round(540 * .12), width: Math.round(960 * .42), height: Math.round(540 * .72) };
await page.screenshot({ path: `${out}/f00_before.png`, clip });
for (let i = from; i < to; i++) await page.keyboard.press('ArrowDown');
await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
const n = await page.evaluate(() => document.getAnimations().length);
console.log('paused animations:', n);
for (let k = 0; k < 14; k++) {
  const t = 33 * k + 16;
  await page.evaluate((t) => document.getAnimations().forEach((a) => { a.currentTime = t; }), t);
  await page.screenshot({ path: `${out}/f${String(k + 1).padStart(2, '0')}_t${t}.png`, clip });
}
await browser.close(); srv.kill();
