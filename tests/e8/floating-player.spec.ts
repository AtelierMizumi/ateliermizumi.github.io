import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as any).__skipLoading = true;
    localStorage.removeItem('atelier.player.v1');
  });
  // Stand-in for the embed so the test never touches the network and can count loads.
  await page.route('https://open.spotify.com/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html><body>spotify stub</body></html>' }),
  );
});

test('player stays mounted and its iframe is not reloaded across page changes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/');
  const player = page.locator('#atelier-player');
  await expect(player).toHaveAttribute('data-open', '0');
  await player.locator('.player__pill').click();
  await expect(player).toHaveAttribute('data-open', '1');

  await player.locator('[data-player-album]').first().click();
  const frame = player.locator('iframe.player__frame');
  await expect(frame).toHaveAttribute('src', /open\.spotify\.com\/embed\/album\//);
  await page.waitForTimeout(1500); // let the first load finish before counting
  await page.evaluate(() => {
    const f = document.querySelector('iframe.player__frame') as HTMLIFrameElement;
    (window as any).__frameNode = f;
    (window as any).__loads = 0;
    f.addEventListener('load', () => ((window as any).__loads += 1));
  });

  await page.evaluate(() => (document.querySelector('a[href="/about/"]') as HTMLElement)?.click());
  await page.waitForURL('**/about/');
  await page.waitForTimeout(1500);

  const result = await page.evaluate(() => ({
    sameNode: document.querySelector('iframe.player__frame') === (window as any).__frameNode,
    loads: (window as any).__loads,
  }));
  expect(result.sameNode).toBe(true);
  expect(result.loads).toBe(0);
});

test('pasting a link loads it, a bad link is rejected, and the corner button moves the player', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto('/music/');
  const player = page.locator('#atelier-player');
  await expect(player).toHaveAttribute('data-open', '1');

  await player.locator('[data-player-input]').fill('https://example.com/nope');
  await player.locator('[data-player-go]').click();
  await expect(player.locator('[data-player-msg]')).not.toBeEmpty();
  await expect(player.locator('iframe')).toHaveCount(0);

  await player.locator('[data-player-input]').fill('https://open.spotify.com/album/5DFy4n6tGVadO1bqkEQw1I');
  await player.locator('[data-player-go]').click();
  await expect(player.locator('iframe.player__frame')).toHaveAttribute('src', /album\/5DFy4n6tGVadO1bqkEQw1I/);

  await expect(player).toHaveAttribute('data-corner', 'bl');
  await player.locator('[data-player-move]').click();
  await expect(player).toHaveAttribute('data-corner', 'br');
});
