import { test, expect, Page } from '@playwright/test';

// Constraints for slice E1 (the gate is the frame-by-frame comparison with the reference video, see docs/rebuild/site/2026-11-19-e1-selection-analysis.md).
const cur = (p: Page) => p.evaluate(() => (window as any).__menu.cur as number);
const selectedCount = (p: Page) => p.locator('.menu__item[data-selected]').count();
async function open(p: Page) { await p.goto('/'); await p.evaluate(() => document.fonts.ready); await p.waitForFunction(() => (window as any).__menu); }

// Real controllers on the developer's machine (and Steam's virtual pads) would press buttons during a run: every test starts with no gamepads.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('keyboard: arrows, w/s, j/k, Home/End and digits move the selection; exactly one item is selected', async ({ page }) => {
  await open(page);
  expect(await cur(page)).toBe(0);
  for (const [key, want] of [['ArrowDown', 1], ['s', 2], ['j', 3], ['ArrowUp', 2], ['w', 1], ['k', 0], ['End', 5], ['Home', 0], ['5', 4], ['6', 5], ['1', 0]] as [string, number][]) {
    await page.keyboard.press(key);
    expect(await cur(page), key).toBe(want);
    expect(await selectedCount(page)).toBe(1);
  }
});

test('hover selects an item', async ({ page }) => {
  await open(page);
  await page.locator('.menu__item').nth(3).hover();
  expect(await cur(page)).toBe(3);
});

test('selected word is black with a red copy clipped to the wedge; the others keep one of the three cyans', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(500);
  const s = await page.evaluate(() => {
    const sel = document.querySelector('.menu__item[data-selected]') as HTMLElement, other = document.querySelectorAll('.menu__item')[3] as HTMLElement;
    const red = sel.querySelector('.menu__red') as HTMLElement;
    return { selColor: getComputedStyle(sel).color, redDisplay: getComputedStyle(red).display, redClip: getComputedStyle(red).clipPath, otherColor: getComputedStyle(other).color,
      otherRedDisplay: getComputedStyle(other.querySelector('.menu__red') as HTMLElement).display, scale: getComputedStyle(sel).scale };
  });
  expect(s.selColor).toBe('rgb(5, 6, 15)');
  expect(s.redDisplay).toBe('block'); expect(s.redClip).toContain('polygon');
  expect(s.otherRedDisplay).toBe('none');
  expect(['rgb(22, 207, 251)', 'rgb(125, 230, 253)', 'rgb(119, 254, 252)']).toContain(s.otherColor);
  expect(Number(s.scale)).toBeCloseTo(1.3, 2);
});

test('the selection motion settles within 200 ms (apart from the endless pink pulse)', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowDown');
  const ends = await page.evaluate(() => document.getAnimations().filter((a) => !(a instanceof CSSTransition) && a.effect!.getTiming().iterations !== Infinity).map((a) => a.effect!.getComputedTiming().endTime as number));
  expect(ends.length).toBeGreaterThan(5);
  expect(Math.max(...ends)).toBeLessThanOrEqual(200);
  const pulse = await page.evaluate(() => document.getAnimations().filter((a) => a.effect!.getTiming().iterations === Infinity).map((a) => a.effect!.getTiming().duration));
  expect(pulse).toEqual([750]);
});

test('an item whose page is not built yet does not navigate and says so', async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.querySelectorAll('.menu__item')[1].setAttribute('data-soon', ''));   // simulate an unbuilt page
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-q]')).toHaveText('Mục này sắp có');
  expect(new URL(page.url()).pathname).toBe('/');
});

test('re-initialising three times (as a ClientRouter swap would) does not stack listeners: one key press moves one step', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 3; i++) await page.evaluate(() => (window as any).__menuInit());
  await page.keyboard.press('ArrowDown');
  expect(await cur(page)).toBe(1);
});

test('touch: first tap selects, second tap opens', async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, baseURL: 'http://127.0.0.1:4430' });
  const page = await ctx.newPage(); await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); await open(page);
  const archive = page.locator('.menu__item').nth(4);
  await archive.tap();
  expect(await cur(page)).toBe(4); expect(new URL(page.url()).pathname).toBe('/');
  await archive.tap();
  await page.waitForURL('**/archives/');
  await ctx.close();
});

test('reduced motion: no endless animation and nothing longer than 20 ms', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page); await page.keyboard.press('ArrowDown');
  const a = await page.evaluate(() => document.getAnimations().map((x) => ({ inf: x.effect!.getTiming().iterations === Infinity, dur: x.effect!.getComputedTiming().endTime as number })));
  expect(a.filter((x) => x.inf).length).toBe(0);
  expect(Math.max(0, ...a.map((x) => x.dur))).toBeLessThanOrEqual(20);   // only the design system's 1 ms colour transitions may remain
});

for (const [w, h] of [[1440, 810], [390, 844]]) {
  test(`layout at ${w}x${h}: every menu word is inside the viewport and clear of the count box and the guide`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await open(page);
    for (let i = 0; i < 6; i++) {                              // check with each item selected (the selected word is larger)
      await page.keyboard.press(i === 0 ? 'Home' : 'ArrowDown'); await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const box = (e: Element) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
        const words = [...document.querySelectorAll('.menu__text')].map(box), count = box(document.querySelector('.home__count')!), guide = box(document.querySelector('.guide')!);
        return { words, count, guide, w: innerWidth, h: innerHeight };
      });
      const hit = (a: any, b: any) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
      for (const wd of r.words) {
        expect(wd.x, `sel ${i} left`).toBeGreaterThanOrEqual(0); expect(wd.r, `sel ${i} right`).toBeLessThanOrEqual(r.w - 4);
        expect(wd.y).toBeGreaterThanOrEqual(0); expect(wd.b).toBeLessThanOrEqual(r.h);
        expect(hit(wd, r.count), 'count box').toBe(false); expect(hit(wd, r.guide), 'guide').toBe(false);
      }
    }
  });
}

for (const [w, h] of [[1440, 810], [390, 844]]) {
  test(`overlap at ${w}x${h}: no two adjacent menu words overlap by more than 22% of the smaller one, in any selection state`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await open(page);
    const worst = await page.evaluate(() => {
      const area = (p: number[][]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
      const side = (a: number[], b: number[], p: number[]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      const clip = (subj: number[][], clipP: number[][]) => { let out = subj; const ccw = side(clipP[0], clipP[1], clipP[2]) > 0;
        for (let i = 0; i < clipP.length && out.length; i++) { const a = clipP[i], b = clipP[(i + 1) % clipP.length], inp = out; out = [];
          const inside = (p: number[]) => (ccw ? side(a, b, p) >= 0 : side(a, b, p) <= 0);
          const inter = (p: number[], q: number[]) => { const sp = side(a, b, p), sq = side(a, b, q), t = sp / (sp - sq); return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]; };
          for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length]; if (inside(p)) { out.push(p); if (!inside(q)) out.push(inter(p, q)); } else if (inside(q)) out.push(inter(p, q)); } }
        return out; };
      const items = [...document.querySelectorAll<HTMLElement>('.menu__item')], lis = items.map((a) => a.parentElement as HTMLElement);
      let worst = 0;
      for (let sel = 0; sel < items.length; sel++) {
        (window as any).__menu.select(sel, false); document.getAnimations().forEach((a) => { if (a.effect!.getTiming().iterations !== Infinity) a.finish(); });
        const quads = items.map((el, k) => {
          const sv = [el.style.rotate, el.style.scale, lis[k].style.translate], tr = lis[k].style.translate;
          el.style.rotate = '0deg'; el.style.scale = '1'; lis[k].style.translate = '0 0'; const r = el.getBoundingClientRect();
          el.style.rotate = sv[0]; el.style.scale = sv[1]; lis[k].style.translate = sv[2];
          const fs = parseFloat(getComputedStyle(el).fontSize), m = (tr || '0 0').split(' ').map((v) => parseFloat(v) * fs);
          const rot = parseFloat(getComputedStyle(el).getPropertyValue('--rot')) * Math.PI / 180, sc = k === sel ? 1.3 : 1, c = Math.cos(rot), s = Math.sin(rot);
          const cx = r.left + r.width / 2 + (m[0] || 0), cy = r.top + r.height / 2 + (m[1] || 0);
          return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const px = x * r.width / 2 * sc, py = y * r.height / 2 * sc; return [cx + px * c - py * s, cy + px * s + py * c]; });
        });
        for (let i = 0; i + 1 < quads.length; i++) { const it = clip(quads[i], quads[i + 1]); if (it.length >= 3) worst = Math.max(worst, area(it) / Math.min(area(quads[i]), area(quads[i + 1]))); }
      }
      return worst;
    });
    expect(worst).toBeLessThanOrEqual(.22);
  });
}

test('gamepad (mocked, standard mapping): D-pad down moves the selection, A opens, and the prompts switch to the controller', async ({ page }) => {
  await page.addInitScript(() => {
    const pad: any = { id: 'Xbox 360 Controller (STANDARD GAMEPAD)', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    (window as any).__pad = pad; navigator.getGamepads = () => [pad];
  });
  await open(page);
  const tap = async (i: number) => { await page.evaluate((i) => { (window as any).__pad.buttons[i].pressed = true; }, i); await page.waitForTimeout(150); await page.evaluate((i) => { (window as any).__pad.buttons[i].pressed = false; }, i); await page.waitForTimeout(100); };
  await tap(13);                                              // D-pad down
  expect(await cur(page)).toBe(1);
  expect(await page.locator('[data-prompts] svg text').first().textContent()).toBe('A');   // Xbox prompt set (confirm = green A)
  await tap(0);                                               // A
  await page.waitForURL('**/projects/');
});

test('gamepad: a device without the standard mapping (a gaming mouse, for example) is ignored', async ({ page }) => {
  await page.addInitScript(() => {
    const pad: any = { id: 'Some Gaming Mouse', mapping: '', connected: true, axes: [0, 0], buttons: Array.from({ length: 12 }, (_, i) => ({ pressed: i === 0 })) };
    navigator.getGamepads = () => [pad];
  });
  await open(page); await page.waitForTimeout(600);
  expect(new URL(page.url()).pathname).toBe('/');            // its button 0 is held down and still nothing opens
  expect(await cur(page)).toBe(0);
});
