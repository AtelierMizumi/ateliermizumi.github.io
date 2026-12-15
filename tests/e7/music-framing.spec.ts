import { test, expect, type Page } from '@playwright/test';

const HERO_LOCAL_ORIGIN = process.env.HERO_LOCAL_ORIGIN || 'http://127.0.0.1:4191';

interface HeroMetricsPayload {
  type: 'atelier:metrics';
  sceneId: string;
  viewport: { width: number; height: number };
  bones: {
    head: { x: number; y: number } | null;
    neck: { x: number; y: number } | null;
  };
  alphaBbox: { x: number; y: number; width: number; height: number } | null;
}

function rectIntersectionArea(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
): number {
  const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return ix * iy;
}

async function routeEmbedToLocal(page: Page): Promise<void> {
  await page.route('https://p3r-menu.minhthuan.dev/**', async (route) => {
    const reqUrl = new URL(route.request().url());
    const target = `${HERO_LOCAL_ORIGIN}${reqUrl.pathname}${reqUrl.search}`;
    try {
      const res = await route.fetch({ url: target });
      await route.fulfill({ response: res });
    } catch {
      await route.abort();
    }
  });
}

async function queryHeroMetrics(page: Page): Promise<HeroMetricsPayload> {
  return page.evaluate(async () => {
    const iframe = document.querySelector<HTMLIFrameElement>('[data-makoto-frame]');
    if (!iframe?.contentWindow) throw new Error('Missing [data-makoto-frame] iframe');
    return new Promise<HeroMetricsPayload>((resolveMetrics, rejectMetrics) => {
      const timer = window.setTimeout(
        () => rejectMetrics(new Error('Timeout waiting for atelier:metrics from ?embed=hero')),
        3000,
      );
      const onMsg = (ev: MessageEvent) => {
        if (ev.data && ev.data.type === 'atelier:metrics') {
          window.clearTimeout(timer);
          window.removeEventListener('message', onMsg);
          resolveMetrics(ev.data as HeroMetricsPayload);
        }
      };
      window.addEventListener('message', onMsg);
      iframe.contentWindow!.postMessage({ type: 'atelier:query-metrics' }, '*');
    });
  });
}

for (const vp of [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
]) {
  test(`/music/ @ ${vp.width}x${vp.height}: Makoto head is cleanly framed inside viewport with 0% occlusion by #atelier-player or .scene__slab`, async ({
    page,
  }) => {
    await routeEmbedToLocal(page);
    await page.setViewportSize(vp);
    await page.goto('/music/');
    await page.waitForSelector('[data-makoto-frame][data-ready="1"]', { timeout: 15_000 });
    await page.waitForTimeout(1400);

    const metrics = await queryHeroMetrics(page);
    expect(metrics.bones.head, '3D head bone projection must be non-null').not.toBeNull();

    const frameRect = await page.locator('[data-makoto-frame]').boundingBox();
    expect(frameRect).not.toBeNull();

    // Scale 1920x1080 metrics coords (or iframe viewport coords) into host CSS pixels
    const scaleX = frameRect!.width / metrics.viewport.width;
    const scaleY = frameRect!.height / metrics.viewport.height;
    const hx = frameRect!.x + metrics.bones.head!.x * scaleX;
    const hy = frameRect!.y + metrics.bones.head!.y * scaleY;
    const headRadius = Math.round(0.065 * vp.height);
    const headBox = {
      left: hx - headRadius,
      top: hy - headRadius,
      right: hx + headRadius,
      bottom: hy + headRadius,
    };

    const margin = 24;
    expect(headBox.left, `headBox.left=${headBox.left} clipped`).toBeGreaterThanOrEqual(margin);
    expect(headBox.top, `headBox.top=${headBox.top} clipped`).toBeGreaterThanOrEqual(margin);
    expect(headBox.right, `headBox.right=${headBox.right} clipped`).toBeLessThanOrEqual(vp.width - margin);
    expect(headBox.bottom, `headBox.bottom=${headBox.bottom} clipped`).toBeLessThanOrEqual(vp.height - margin);

    const domBoxes = await page.evaluate(() => {
      const getRect = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      };
      return {
        player: getRect('#atelier-player'),
        slab: getRect('.scene__slab'),
        body: getRect('.scene__body'),
      };
    });

    if (domBoxes.player) {
      expect(
        rectIntersectionArea(headBox, domBoxes.player),
        `Head box ${JSON.stringify(headBox)} overlaps #atelier-player ${JSON.stringify(domBoxes.player)}`,
      ).toBe(0);
    }
    if (domBoxes.slab) {
      expect(
        rectIntersectionArea(headBox, domBoxes.slab),
        `Head box ${JSON.stringify(headBox)} overlaps .scene__slab ${JSON.stringify(domBoxes.slab)}`,
      ).toBe(0);
    }
  });
}
