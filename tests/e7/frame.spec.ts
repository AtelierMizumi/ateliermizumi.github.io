import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });
const lum = (c: string) => { const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };

// The question and Back button sit bottom right; on these two scenes that corner is a light shape, so their text must be dark (>= 4.5:1 vs #F7FBFF).
for (const kind of ['lounge', 'contact', 'projects']) {
  test(`${kind}: question and back button are dark on the light corner`, async ({ page }) => {
    await page.goto(`/${kind}/`);
    for (const sel of ['.scene__q', '.scene__back']) {
      const c = await page.locator(sel).evaluate((e) => getComputedStyle(e).color);
      expect((1.05) / (lum(c) + .05), `${kind} ${sel} ${c}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}
// document.scrollWidth cannot catch overflow (the scene is fixed + overflow hidden), so check real boxes at phone width.
for (const kind of ['journal', 'projects', 'portfolio', 'lounge', 'archives', 'contact']) {
  test(`${kind}: body and Back stay inside a 390px viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 }); await page.goto(`/${kind}/`);
    for (const sel of ['.scene__body', '[data-back]']) {
      const r = (await page.locator(sel).boundingBox())!;
      expect(r.x, `${kind} ${sel}`).toBeGreaterThanOrEqual(0); expect(r.x + r.width, `${kind} ${sel}`).toBeLessThanOrEqual(390.5);
      expect(r.y + r.height, `${kind} ${sel}`).toBeLessThanOrEqual(844.5);
    }
  });
}
test('archive list keeps its rows inside the viewport and groups them by year', async ({ page }) => {
  await page.goto('/archives/');
  const groups = await page.$$eval('.submenu__group', (g) => g.map((x) => x.textContent));
  expect(groups.length).toBeGreaterThanOrEqual(1);
  for (const y of groups) expect(y).toMatch(/^20\d\d$/);
  const r = (await page.locator('[data-sub-list]').boundingBox())!;
  expect(r.y + r.height).toBeLessThanOrEqual(810.5);
});
test('lounge audio pause is scoped to the tracks list', async ({ page }) => {
  await page.goto('/lounge/');
  // an unrelated audio element (e.g. future E6 sound) must not be paused by leaving the lounge
  const paused = await page.evaluate(async () => { const a = document.createElement('audio'); let n = 0; a.pause = () => { n++; }; document.body.append(a); document.dispatchEvent(new Event('astro:before-swap')); return n; });
  expect(paused).toBe(0);
});
// Every heading and strong label in a plate must read against the plate (the portfolio name was white on white).
for (const [kind, sel, plate] of [['portfolio', '[data-portfolio] h2', 'rgb(247, 251, 255)'], ['contact', '[data-contacts] strong', 'rgb(247, 251, 255)']] as const) {
  test(`${kind}: ${sel} is dark on its light plate`, async ({ page }) => {
    await page.goto(`/${kind}/`);
    const c = await page.locator(sel).first().evaluate((e) => getComputedStyle(e).color);
    expect(1.05 / (lum(c) + .05), `${kind} ${sel} ${c}`).toBeGreaterThanOrEqual(4.5); void plate;
  });
}
// Seen by eye: the "Về" label was white on the light corner, and the archive disc painted over the post titles.
for (const kind of ['lounge', 'contact', 'archives', 'projects']) {
  test(`${kind}: the Back label reads on the light corner`, async ({ page }) => {
    await page.goto(`/${kind}/`);
    const c = await page.locator('.scene__back b').evaluate((e) => getComputedStyle(e).color);
    expect(1.05 / (lum(c) + .05), `${kind} ${c}`).toBeGreaterThanOrEqual(4.5);
  });
}
for (const [kind, sel] of [['archives', '[data-sub-row]'], ['projects', '[data-sub-row]'], ['portfolio', '[data-portfolio] a'], ['contact', '[data-contacts] a'], ['journal', '[data-sub-row]']]) {
  test(`${kind}: the first link is on top (nothing paints over it)`, async ({ page }) => {
    await page.goto(`/${kind}/`); await page.waitForTimeout(300);
    const box = (await page.locator(sel).first().boundingBox())!;
    // sample the right end of the first line, where the disc used to cover the text
    const hit = await page.evaluate(([x, y, s]) => !!document.elementFromPoint(x as number, y as number)?.closest(s as string), [box.x + box.width - 4, box.y + 8, sel]);
    expect(hit).toBe(true);
  });
}
test('archive: unselected rows sit on a near-opaque dark plate so they read over the disc', async ({ page }) => {
  await page.goto('/archives/');
  const bg = await page.locator('.submenu__row:not([data-list-selected])').first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const a = Number(bg.match(/[\d.]+/g)![3] ?? 1);
  expect(a).toBeGreaterThanOrEqual(.9); expect(lum(bg)).toBeLessThan(.1);
});
