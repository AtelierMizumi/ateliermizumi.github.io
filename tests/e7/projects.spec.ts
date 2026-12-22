import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { navigator.getGamepads = () => []; (window as any).__skipLoading = true; }); });

test('projects lists the nine pinned projects in the cursor list', async ({ page }) => {
  await page.goto('/projects/');
  await expect(page.locator('.scene__slab')).toHaveText('PROJECTS');
  const names = await page.$$eval('[data-sub-row] .submenu__title', (s) => s.map((x) => x.textContent));
  expect(names).toEqual(['p3r-reload-menu', 'mizu-l2d', 'dotfiles', 'Atelier6K / Atelier6K HE', 'p3r-linux-rice', 'nixos-kde-config', 'osu-farm-downloader', 'clawd-kitchen', 'azurlane-daily-tools']);
});
test('external links open safely; internal Atelier6K links stay in the site', async ({ page }) => {
  await page.goto('/projects/');
  const links = await page.$$eval('.submenu__link', (a) => a.map((x) => ({ href: x.getAttribute('href')!, target: x.getAttribute('target'), rel: x.getAttribute('rel') })));
  expect(links.length).toBeGreaterThanOrEqual(9);
  for (const l of links) {
    if (l.href.startsWith('http')) { expect(l.target, l.href).toBe('_blank'); expect(l.rel, l.href).toContain('noopener'); }
    else expect(l.target, l.href).toBeNull();
  }
});
test('Esc returns to the home', async ({ page }) => {
  await page.goto('/projects/'); await page.keyboard.press('Escape'); await page.waitForURL((u) => u.pathname === '/');
});
