import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
    localStorage.setItem('atelier.config.v1', JSON.stringify({ sfxEnabled: true, sfxVolume: 1 }));
    (window as any).__osc = 0;
    const AC = window.AudioContext;
    if (AC) {
      const orig = AC.prototype.createOscillator;
      AC.prototype.createOscillator = function (this: AudioContext) {
        (window as any).__osc += 1;
        return orig.call(this);
      };
    }
  });
  await page.setViewportSize({ width: 1440, height: 810 });
});

const current = (page: import('@playwright/test').Page) =>
  page.locator('[data-submenu]').getAttribute('data-sub-current');

test('cursor starts on the first project and the detail plate follows it', async ({ page }) => {
  await page.goto('/projects/');
  expect(await current(page)).toBe('p3r-reload-menu');
  await expect(page.locator('[data-sub-panel]:not([hidden])')).toHaveCount(1);
  await expect(page.locator('[data-sub-panel]:not([hidden]) h2')).toHaveText('p3r-reload-menu');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect(await current(page)).toBe('dotfiles');
  await expect(page.locator('[data-sub-panel]:not([hidden]) h2')).toHaveText('dotfiles');
  await expect(page.locator('[data-sub-row][data-list-selected]')).toHaveCount(1);
});

test('the cursor wraps around at both ends', async ({ page }) => {
  await page.goto('/projects/');
  await page.keyboard.press('ArrowUp');
  expect(await current(page)).toBe('azurlane-daily-tools');
  await page.keyboard.press('ArrowDown');
  expect(await current(page)).toBe('p3r-reload-menu');
});

test('hovering a row moves the cursor; the wheel over the list steps it', async ({ page }) => {
  await page.goto('/projects/');
  await page.locator('[data-sub-row="clawd-kitchen"]').hover();
  expect(await current(page)).toBe('clawd-kitchen');
  await page.mouse.wheel(0, 120);
  await expect.poll(() => current(page)).toBe('azurlane-daily-tools');
});

test('moving the cursor and confirming both play a sound', async ({ page }) => {
  await page.goto('/projects/');
  const before = await page.evaluate(() => (window as any).__osc as number);
  await page.keyboard.press('ArrowDown');
  const afterMove = await page.evaluate(() => (window as any).__osc as number);
  expect(afterMove).toBeGreaterThan(before);
  const popup = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  const afterOpen = await page.evaluate(() => (window as any).__osc as number);
  expect(afterOpen).toBeGreaterThan(afterMove);
  await (await popup).close();
});

test('typing in the player input does not move the cursor', async ({ page }) => {
  await page.goto('/projects/');
  await page.locator('#atelier-player .player__pill').click();
  await page.locator('[data-player-input]').focus();
  await page.keyboard.type('sss');
  expect(await current(page)).toBe('p3r-reload-menu');
});

test('Esc still returns to the root menu', async ({ page }) => {
  await page.goto('/projects/');
  await page.keyboard.press('Escape');
  await page.waitForURL((u) => u.pathname === '/');
});

test('journal: one row per post, a counter, and Enter opens the selected post', async ({ page }) => {
  await page.goto('/journal/');
  const rows = await page.locator('[data-sub-row]').count();
  expect(rows).toBeGreaterThanOrEqual(5);
  await expect(page.locator('[data-sub-count]')).toHaveText(`01 / ${String(rows).padStart(2, '0')}`);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-sub-count]')).toHaveText(`02 / ${String(rows).padStart(2, '0')}`);
  const wanted = await page.locator('[data-sub-panel]:not([hidden]) a.submenu__link').getAttribute('href');
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.pathname === wanted);
});

test('journal: the series filter narrows the cursor to matching posts and resets it', async ({ page }) => {
  await page.goto('/journal/');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.goto('/journal/?series=atelier6k');
  await expect(page.locator('[data-sub-count]')).toHaveText('01 / 01');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-sub-count]')).toHaveText('01 / 01');
  await expect(page.locator('[data-sub-panel]:not([hidden])')).toHaveCount(1);
});

test('archive: rows are grouped by month and the cursor works the same way', async ({ page }) => {
  await page.goto('/archives/');
  await expect(page.locator('.submenu__group').first()).toHaveText(/^20\d\d · (0[1-9]|1[0-2])$/);
  const first = await page.locator('[data-submenu]').getAttribute('data-sub-current');
  await page.keyboard.press('ArrowDown');
  expect(await page.locator('[data-submenu]').getAttribute('data-sub-current')).not.toBe(first);
});

test('Enter opens the selected row straight away, without touching an arrow key first', async ({ page }) => {
  await page.goto('/journal/');
  const wanted = await page.locator('[data-sub-panel]:not([hidden]) a.submenu__link').getAttribute('href');
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.pathname === wanted);
});

test('contact: three rows, the detail shows the value and a safe action', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page.locator('[data-sub-row]')).toHaveCount(3);
  await expect(page.locator('[data-sub-panel]:not([hidden]) h2')).toHaveText('Email');
  await expect(page.locator('[data-sub-panel]:not([hidden]) .submenu__value')).toHaveText('me@minhthuan.dev');
  await page.keyboard.press('ArrowDown');
  const link = page.locator('[data-sub-panel]:not([hidden]) a.submenu__link');
  await expect(link).toHaveAttribute('href', 'https://github.com/AtelierMizumi');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
});

test('about: rows come from about.md and its links stay safe', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.locator('[data-sub-row]')).toHaveCount(4);
  await expect(page.locator('[data-sub-panel]:not([hidden]) h2')).toHaveText('Hello');
  const inline = await page.$$eval('.submenu__inline[href^="http"]', (a) => a.map((x) => x.getAttribute('rel')));
  expect(inline.length).toBeGreaterThan(0);
  for (const r of inline) expect(r).toContain('noopener');
});

test('portfolio: profile first, then one row per link, translated on the language switch', async ({ page }) => {
  await page.goto('/portfolio/');
  await expect(page.locator('[data-sub-panel]:not([hidden]) h2')).toHaveText('Minh Thuận Trần');
  await page.locator('[data-lang-btn="en"]').click();
  await expect(page.locator('[data-sub-row]').first().locator('.submenu__title')).toHaveText('Profile');
  await expect(page.locator('[data-portfolio-fact="1"]')).toContainText('cozy games');
});
