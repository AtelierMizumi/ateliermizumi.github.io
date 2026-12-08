// Measures how much adjacent menu words overlap (area of the intersection of their rotated boxes / area of the smaller one),
// in every selection state. With --tune it searches rot/off values that keep the game's pattern but reduce the worst overlap.
// Usage: node scripts/menu-overlap.mjs [--tune] [W H]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const tune = process.argv.includes('--tune');
const nums = process.argv.filter((a) => /^\d+$/.test(a)).map(Number);
const [W, H] = [nums[0] ?? 1440, nums[1] ?? 810];
const srv = spawn('python3', ['-m', 'http.server', '4450', '--bind', '127.0.0.1', '-d', 'dist'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', args: ['--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://127.0.0.1:4450/', { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
await page.evaluate(() => {
  const area = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const clip = (subj, clipP) => { let out = subj; const n = clipP.length;
    const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const ccw = side(clipP[0], clipP[1], clipP[2]) > 0;
    for (let i = 0; i < n && out.length; i++) { const a = clipP[i], b = clipP[(i + 1) % n], inp = out; out = [];
      const inside = (p) => (ccw ? side(a, b, p) >= 0 : side(a, b, p) <= 0);
      const inter = (p, q) => { const sp = side(a, b, p), sq = side(a, b, q), t = sp / (sp - sq); return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]; };
      for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length];
        if (inside(p)) { out.push(p); if (!inside(q)) out.push(inter(p, q)); } else if (inside(q)) out.push(inter(p, q)); } }
    return out; };
  window.__measure = () => {
    const items = [...document.querySelectorAll('.menu__item')], lis = items.map((a) => a.parentElement);
    const rows = [];
    for (let sel = 0; sel < items.length; sel++) {
      window.__menu.select(sel, false); document.getAnimations().forEach((a) => { if (a.effect.getTiming().iterations !== Infinity) a.finish(); });
      const base = items.map((el, k) => { const sv = [el.style.rotate, el.style.scale, lis[k].style.translate]; const tr = lis[k].style.translate;
        el.style.rotate = '0deg'; el.style.scale = '1'; lis[k].style.translate = '0 0'; const r = el.getBoundingClientRect(); el.style.rotate = sv[0]; el.style.scale = sv[1]; lis[k].style.translate = sv[2];
        const fs = parseFloat(getComputedStyle(el).fontSize); const m = (tr || '0 0').split(' ').map((v) => parseFloat(v) * fs);
        return { r, rot: parseFloat(getComputedStyle(el).getPropertyValue('--rot')), sc: k === sel ? 1.3 : 1, dx: m[0] || 0, dy: m[1] || 0 }; });
      const quads = base.map((b) => { const cx = b.r.left + b.r.width / 2 + b.dx, cy = b.r.top + b.r.height / 2 + b.dy, a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const px = x * b.r.width / 2 * b.sc, py = y * b.r.height / 2 * b.sc; return [cx + px * c - py * s, cy + px * s + py * c]; }); });
      for (let i = 0; i + 1 < quads.length; i++) { const inter = clip(quads[i], quads[i + 1]); const f = inter.length >= 3 ? area(inter) / Math.min(area(quads[i]), area(quads[i + 1])) : 0; rows.push({ sel, pair: i, f }); }
    }
    return rows;
  };
  window.__apply = (rot, off) => { document.querySelectorAll('.menu__item').forEach((a, i) => a.style.setProperty('--rot', rot[i] + 'deg')); document.querySelectorAll('.menu__li').forEach((l, i) => l.style.setProperty('--off', off[i])); };
});
const names = await page.evaluate(() => [...document.querySelectorAll('.menu__text')].map((e) => e.textContent));
const report = async () => {
  const rows = await page.evaluate(() => window.__measure());
  const worst = {}; rows.forEach((r) => { const k = names[r.pair] + '/' + names[r.pair + 1]; worst[k] = Math.max(worst[k] ?? 0, r.f); });
  return { worst, max: Math.max(...rows.map((r) => r.f)), sumsq: rows.reduce((s, r) => s + r.f * r.f, 0) };
};
const fmt = (o) => Object.entries(o.worst).map(([k, v]) => `${k}: ${(v * 100).toFixed(0)}%`).join('  |  ');
const start = await page.evaluate(() => ({ rot: [...document.querySelectorAll('.menu__item')].map((a) => parseFloat(a.style.getPropertyValue('--rot'))), off: [...document.querySelectorAll('.menu__li')].map((l) => parseFloat(getComputedStyle(l).getPropertyValue('--off') || l.style.getPropertyValue('--off'))) }));
console.log('viewport', W, H, 'start rot', JSON.stringify(start.rot), 'off', JSON.stringify(start.off));
const r0 = await report(); console.log('current  worst overlap per pair (any selection):', fmt(r0), '\n         max', (r0.max * 100).toFixed(0) + '%');
if (tune) {
  const target = start.rot, off0 = start.off;
  const bounds = target.map((t, i) => (i === target.length - 1 ? [5.5, 11] : [-27, -1]));   // keep last item (CONFIG) counter-slanted +6..+11 deg
  let best = { rot: target.slice(), off: off0.slice(), cost: 1e9 }, cur = { rot: target.slice(), off: off0.slice() };
  const LIMIT = +(process.env.LIMIT ?? .20);                    // worst allowed overlap of a pair, as a fraction of the smaller word
  const cost = (o, rot, off) => 40 * Math.max(0, o.max - LIMIT) + 2 * o.sumsq + .012 * rot.reduce((s, r, i) => s + (r - target[i]) ** 2, 0) + .6 * off.reduce((s, v, i) => s + (v - off0[i]) ** 2, 0);
  const evalp = async (rot, off) => { await page.evaluate(([r, o]) => window.__apply(r, o), [rot, off]); return report(); };
  let curC = cost(r0, cur.rot, cur.off); best.cost = curC;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let it = 0; it < 420; it++) {
    const rot = cur.rot.map((v, i) => Math.min(bounds[i][1], Math.max(bounds[i][0], v + (rnd() - .5) * 6))), off = cur.off.map((v) => Math.min(1.3, Math.max(0, v + (rnd() - .5) * .5)));
    const o = await evalp(rot, off), c = cost(o, rot, off);
    if (c < curC) { cur = { rot, off }; curC = c; if (c < best.cost) best = { rot: rot.map((v) => +v.toFixed(1)), off: off.map((v) => +v.toFixed(2)), cost: c, o }; }
  }
  await page.evaluate(([r, o]) => window.__apply(r, o), [best.rot, best.off]);
  const r1 = await report();
  console.log('tuned    worst overlap per pair:', fmt(r1), '\n         max', (r1.max * 100).toFixed(0) + '%');
  console.log('BEST rot', JSON.stringify(best.rot), 'off', JSON.stringify(best.off));
}
await browser.close(); srv.kill();
