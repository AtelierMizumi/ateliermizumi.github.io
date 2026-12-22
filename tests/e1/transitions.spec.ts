import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test, expect, type Page } from '@playwright/test';

const SCRATCH_DIR =
  '/home/thuanc177/.gemini/antigravity/brain/a7100e2b-e681-4155-a0b7-63007a666af7/scratch';

interface ScreencastFrame {
  tsSec: number;
  buf: Buffer;
}

async function open(p: Page, path = '/') {
  await p.goto(path);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
}

async function captureDuringAction(
  page: Page,
  action: () => Promise<void>,
  waitUrlPredicate: (url: URL) => boolean,
): Promise<{ frames: ScreencastFrame[]; wallMs: number }> {
  const cdp = await page.context().newCDPSession(page);
  const frames: ScreencastFrame[] = [];
  cdp.on('Page.screencastFrame', async (ev) => {
    frames.push({
      tsSec: ev.metadata.timestamp ?? performance.now() / 1000,
      buf: Buffer.from(ev.data, 'base64'),
    });
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId });
    } catch {
      /* session closed */
    }
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
  await page.waitForTimeout(60);

  const preActionIdx = Math.max(0, frames.length - 1);
  const t0 = Date.now();
  await action();
  await page.waitForURL(waitUrlPredicate, { timeout: 5000 });
  await page.waitForFunction(
    () =>
      !(window as unknown as { __vtPending?: boolean }).__vtPending &&
      !document.documentElement.hasAttribute('data-vt'),
    { timeout: 5000 },
  );
  await page.waitForTimeout(180);
  const wallMs = Date.now() - t0 - 180;

  await cdp.send('Page.stopScreencast');
  await cdp.detach();
  const settled = await page.screenshot({ type: 'jpeg', quality: 90 });
  return {
    frames: [...frames.slice(preActionIdx), { tsSec: Date.now() / 1000, buf: settled }],
    wallMs,
  };
}

function analyzeTransitionFrames(
  frames: ScreencastFrame[],
  tag: string,
): {
  midProgressiveFrac: number;
  hasTwoBubbles: boolean;
  topRightArea: number;
  bottomLeftArea: number;
  visualDurationMs: number;
  components: Array<{ area: number; nx: number; ny: number }>;
} {
  const dir = join(SCRATCH_DIR, `site_vt_${tag}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  frames.forEach((f, idx) => {
    writeFileSync(join(dir, `${String(idx).padStart(3, '0')}.jpg`), f.buf);
  });
  const tsJson = JSON.stringify(frames.map((f) => f.tsSec));

  const py = `
import json, os, sys
from PIL import Image
import numpy as np

d = sys.argv[1]
ts = json.loads(sys.argv[2])
files = sorted(f for f in os.listdir(d) if f.endswith(('.png', '.jpg')))
if len(files) < 3:
    print(json.dumps({"midProgressiveFrac": 0, "hasTwoBubbles": False, "topRightArea": 0, "bottomLeftArea": 0, "visualDurationMs": 0, "components": []}))
    sys.exit(0)

imgs = [np.array(Image.open(os.path.join(d, f)).convert('RGB'), dtype=np.int16) for f in files]
first, last = imgs[0], imgs[-1]
H, W = first.shape[:2]

# Measure true revealed transition progress (ignoring live background water wave drift)
changed = np.max(np.abs(last - first), axis=2) > 18
total_change = max(float(changed.mean()), 0.01)
progress = []
for i, im in enumerate(imgs):
    diff_first = np.max(np.abs(im - first), axis=2) > 18
    diff_last = np.max(np.abs(im - last), axis=2) > 18
    revealed = diff_first & (~diff_last)
    still_old = changed & (~diff_first)
    frac_revealed = min(1.0, float(revealed.mean()) / total_change)
    frac_still_old = min(1.0, float(still_old.mean()) / total_change)
    progress.append((i, frac_revealed, frac_still_old))

# Frames with >= 8% revealed AND >= 5% unrevealed old-route content (excludes post-wipe 6Hz caustic stepping)
mid_frames = [p for p in progress if p[1] >= 0.08 and p[2] >= 0.05]
moving = [p[0] for p in mid_frames]
vis_dur_ms = (ts[moving[-1]] - ts[moving[0]]) * 1000.0 if len(moving) >= 2 else 0.0

# Connected components on earliest mid frame (0.08 <= frac_revealed <= 0.65)
best_mid = None
for p in progress:
    if 0.08 <= p[1] <= 0.65:
        best_mid = p[0]
        break
if best_mid is None and mid_frames:
    best_mid = mid_frames[0][0]

comps_out = []
has_two = False
tr_area = 0
bl_area = 0
if best_mid is not None:
    mask = (np.max(np.abs(imgs[best_mid] - first), axis=2) > 18) & (np.max(np.abs(imgs[best_mid] - last), axis=2) <= 18)
    # Pure numpy/BFS 4-connected components on downsampled 4x grid for speed without cv2 dependency
    sub = mask[::4, ::4]
    sh, sw = sub.shape
    vis = np.zeros_like(sub, dtype=bool)
    for y in range(sh):
        for x in range(sw):
            if sub[y, x] and not vis[y, x]:
                stack = [(y, x)]
                vis[y, x] = True
                pts = []
                while stack:
                    cy, cx = stack.pop()
                    pts.append((cx, cy))
                    for dy, dx in ((-1,0),(1,0),(0,-1),(0,1)):
                        ny, nx = cy+dy, cx+dx
                        if 0 <= ny < sh and 0 <= nx < sw and sub[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            stack.append((ny, nx))
                area = len(pts) * 16
                if area >= 1500:
                    mcx = sum(p[0]*4 for p in pts) / len(pts)
                    mcy = sum(p[1]*4 for p in pts) / len(pts)
                    comps_out.append({"area": area, "nx": round(mcx / W, 3), "ny": round(mcy / H, 3)})
    comps_out.sort(key=lambda c: c["area"], reverse=True)
    tr = [c for c in comps_out if c["nx"] > 0.55 and c["ny"] < 0.45]
    bl = [c for c in comps_out if c["nx"] < 0.45 and c["ny"] > 0.55]
    if tr and bl:
        has_two = True
        tr_area = tr[0]["area"]
        bl_area = bl[0]["area"]

print(json.dumps({
    "midProgressiveFrac": len(mid_frames),
    "hasTwoBubbles": has_two,
    "topRightArea": tr_area,
    "bottomLeftArea": bl_area,
    "visualDurationMs": round(vis_dur_ms, 1),
    "components": comps_out,
}))
`;
  const out = execFileSync('python3', ['-c', py, dir, tsJson], { encoding: 'utf8' });
  return JSON.parse(out.trim());
}

test.beforeEach(async ({ page }) => {
  await page.route('**p3r-menu.minhthuan.dev**', (r) => r.abort());
  await page.addInitScript(() => {
    navigator.getGamepads = () => [];
    (window as unknown as { __skipLoading?: boolean }).__skipLoading = true;
    const plays: Array<{ url: string; ts: number }> = [];
    (window as unknown as { __SITE_AUDIO_LOG__: typeof plays }).__SITE_AUDIO_LOG__ = plays;
    const rawMap = new WeakMap<ArrayBuffer, string>();
    const bufMap = new WeakMap<AudioBuffer, string>();
    const origFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const res = await origFetch(input, init);
      if (url.includes('/sfx/')) {
        const origAb = res.arrayBuffer.bind(res);
        res.arrayBuffer = async () => {
          const ab = await origAb();
          rawMap.set(ab, url);
          return ab;
        };
      }
      return res;
    };
    const OrigAC = window.AudioContext;
    if (OrigAC) {
      const origDecode = OrigAC.prototype.decodeAudioData;
      OrigAC.prototype.decodeAudioData = function (ab, ok, err) {
        const u = rawMap.get(ab) ?? 'unknown';
        const p = origDecode.call(
          this,
          ab,
          (b) => {
            bufMap.set(b, u);
            ok?.(b);
          },
          err,
        );
        if (p && typeof p.then === 'function') {
          return p.then((b) => {
            bufMap.set(b, u);
            return b;
          });
        }
        return p;
      };
      const origBS = OrigAC.prototype.createBufferSource;
      OrigAC.prototype.createBufferSource = function () {
        const src = origBS.call(this);
        const origStart = src.start.bind(src);
        src.start = function (...args: Parameters<AudioBufferSourceNode['start']>) {
          const u = src.buffer ? (bufMap.get(src.buffer) ?? 'synth') : 'synth';
          plays.push({ url: u, ts: performance.now() });
          return origStart(...args);
        };
        return src;
      };
    }
  });
});

test('forward: visible progressive wipe completes within ~250 ms (<= 340 ms) without hard cut or fallback flash', async ({
  page,
}) => {
  await open(page);
  await page.mouse.click(50, 50); // unlock AudioContext

  const { frames } = await captureDuringAction(
    page,
    () => page.keyboard.press('Enter'),
    (u) => u.pathname === '/journal/',
  );

  const stats = analyzeTransitionFrames(frames, 'forward');
  expect(
    stats.midProgressiveFrac,
    `Expected visible mid-transition wipe frames, got ${JSON.stringify(stats)}`,
  ).toBeGreaterThanOrEqual(2);
  expect(stats.visualDurationMs, `Forward wipe duration ${stats.visualDurationMs} ms`).toBeLessThanOrEqual(340);
});

test('back: two opposite-corner bubbles (Top-Right > Bottom-Left) reveal root in ~250 ms and play back SFX once', async ({
  page,
}) => {
  await open(page, '/journal/');
  await page.mouse.click(50, 50); // unlock AudioContext
  const preIdx = await page.evaluate(
    () => (window as unknown as { __SITE_AUDIO_LOG__: Array<{ url: string }> }).__SITE_AUDIO_LOG__.length,
  );

  const { frames } = await captureDuringAction(
    page,
    () => page.keyboard.press('Escape'),
    (u) => u.pathname === '/',
  );

  const stats = analyzeTransitionFrames(frames, 'return');
  expect(
    stats.hasTwoBubbles,
    `Expected 2 opposite-corner bubbles (Top-Right + Bottom-Left), got ${JSON.stringify(stats)}`,
  ).toBe(true);
  expect(
    stats.topRightArea,
    `Top-Right bubble (${stats.topRightArea}) must be larger than Bottom-Left (${stats.bottomLeftArea})`,
  ).toBeGreaterThan(stats.bottomLeftArea);
  expect(stats.visualDurationMs, `Return wipe duration ${stats.visualDurationMs} ms`).toBeLessThanOrEqual(340);

  const backPlays = await page.evaluate(
    (start) =>
      (window as unknown as { __SITE_AUDIO_LOG__: Array<{ url: string }> }).__SITE_AUDIO_LOG__
        .slice(start)
        .filter((e) => e.url.includes('0002_cancel')),
    preIdx,
  );
  expect(backPlays.length, 'back SFX (0002_cancel) must fire exactly once (no double-play)').toBe(1);
});

test('reduced motion: skips wipe cleanly and still navigates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/journal/');
  expect(await page.evaluate(() => document.documentElement.dataset.vt ?? null)).toBeNull();
});

test('every menu item reaches a screen and Esc returns home', async ({ page }) => {
  for (const [i, path] of [
    '/journal/',
    '/projects/',
    '/portfolio/',
    '/music/',
    '/lounge/',
    '/about/',
    '/archives/',
    '/contact/',
    '/config/',
  ].entries()) {
    await open(page);
    await page.keyboard.press(String(i + 1));
    await page.keyboard.press('Enter');
    await page.waitForURL('**' + path);
    await expect(page.locator('[data-scene]')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForURL((u) => u.pathname === '/');
  }
});
