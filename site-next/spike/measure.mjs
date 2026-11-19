import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const ports = { none: 4393, persist: 4391 };
const servers = Object.entries({ none: 'dist-none', persist: 'dist-persist' }).map(([k, d]) =>
  spawn('python3', ['-m', 'http.server', String(ports[k]), '--bind', '127.0.0.1', '-d', d], { stdio: 'ignore' }));
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = [];
for (const mode of ['none', 'persist']) for (let run = 0; run < 3; run++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  let jsBeforeLoad = 0, jsTotal = 0, loadFired = false;
  page.on('response', async (r) => { if (/\.js$/.test(r.url())) { const n = (await r.body().catch(() => Buffer.alloc(0))).length; jsTotal += n; if (!loadFired) jsBeforeLoad += n; } });
  await page.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
  await page.goto(`http://127.0.0.1:${ports[mode]}/posts/a/`, { waitUntil: 'load' });
  loadFired = true;
  await page.waitForTimeout(2500);
  const lcp = await page.evaluate(() => window.__lcp);
  out.push({ mode, run, lcpMs: Math.round(lcp), jsKBBeforeLoad: +(jsBeforeLoad / 1024).toFixed(1), jsKBTotal: +(jsTotal / 1024).toFixed(1) });
  await ctx.close();
}
await browser.close(); servers.forEach((s) => s.kill());
console.log(JSON.stringify(out, null, 1));
const avg = (m, k) => (out.filter((o) => o.mode === m).reduce((a, o) => a + o[k], 0) / 3).toFixed(1);
for (const m of ['none', 'persist']) console.log(m, 'avg LCP', avg(m, 'lcpMs'), 'ms | JS before load', avg(m, 'jsKBBeforeLoad'), 'KB | JS total', avg(m, 'jsKBTotal'), 'KB');
