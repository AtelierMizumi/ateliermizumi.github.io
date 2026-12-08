#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { chromium } from '@playwright/test';

const VIEWPORTS = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 810 },
  { width: 1280, height: 720 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.vrm': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
  const opts = {
    phase: 1,
    routes: ['/'],
    out: path.join(os.homedir(), '.local/state/agent-artifacts/ateliermizumi.github.io/visual-gate'),
  };
  for (const arg of argv) {
    if (arg.startsWith('--phase=')) opts.phase = Number(arg.slice(8)) || 1;
    else if (arg.startsWith('--routes=')) {
      opts.routes = arg.slice(9).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg.startsWith('--out=')) {
      opts.out = arg.slice(6);
    }
  }
  return opts;
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
      if (!filePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        const htmlFallback = `${filePath}.html`;
        if (fs.existsSync(htmlFallback)) filePath = htmlFallback;
      }
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function launchWithBestGlBackend() {
  const executablePath = fs.existsSync('/usr/bin/google-chrome-stable')
    ? '/usr/bin/google-chrome-stable'
    : undefined;

  const unthrottledFlags = [
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
  ];

  const candidates = [
    {
      name: 'gpu-angle-gl-egl',
      executablePath: '/usr/bin/google-chrome-stable',
      args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', ...unthrottledFlags],
      requireHardware: true,
    },
    {
      name: 'gpu-angle-vulkan',
      args: ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', ...unthrottledFlags],
      requireHardware: true,
    },
    {
      name: 'gpu-egl',
      args: ['--use-gl=egl', '--ignore-gpu-blocklist', ...unthrottledFlags],
      requireHardware: true,
    },
    {
      name: 'swiftshader',
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      requireHardware: false,
    },
  ];

  for (const cand of candidates) {
    let browser;
    try {
      const exe = cand.executablePath && fs.existsSync(cand.executablePath) ? cand.executablePath : executablePath;
      browser = await chromium.launch({ executablePath: exe, args: cand.args });
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 } });
      const page = await ctx.newPage();
      const probe = await page.evaluate(() => {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2');
        if (!gl) return { ok: false, renderer: null, vendor: null };
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        const vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return { ok: true, renderer, vendor };
      });
      await ctx.close();
      if (!probe.ok) {
        await browser.close();
        continue;
      }
      const isSoftware = /swiftshader|llvmpipe|software/i.test(probe.renderer || '');
      if (cand.requireHardware && isSoftware) {
        await browser.close();
        continue;
      }
      return {
        browser,
        glBackend: cand.name,
        webglRenderer: probe.renderer,
        webglVendor: probe.vendor,
        isHardwareGpu: !isSoftware,
      };
    } catch {
      if (browser) await browser.close().catch(() => {});
    }
  }
  throw new Error('Failed to launch Chromium with any WebGL2 backend');
}

function collectInitialEntryGraph(distDir) {
  const indexHtml = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtml)) return new Set();
  const html = fs.readFileSync(indexHtml, 'utf8');
  const queue = [];
  const scriptRe = /<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = scriptRe.exec(html)) !== null) {
    queue.push(path.resolve(distDir, m[1].replace(/^\//, '')));
  }
  const visited = new Set();
  const staticImportRe = /(?:^|[;}\s])import\s*(?:[^"'();]*?\s+from\s*)?["'](\.[^"']+\.js)["']/g;
  while (queue.length > 0) {
    const cur = queue.shift();
    if (visited.has(cur) || !fs.existsSync(cur)) continue;
    visited.add(cur);
    const code = fs.readFileSync(cur, 'utf8');
    let im;
    while ((im = staticImportRe.exec(code)) !== null) {
      queue.push(path.resolve(path.dirname(cur), im[1]));
    }
  }
  return visited;
}

function measureVisitorBundle(distDir) {
  const astroDir = path.join(distDir, '_astro');
  const limitBytes = 30 * 1024;
  if (!fs.existsSync(astroDir)) {
    return {
      initialVisitorFiles: 0,
      initialVisitorGzipBytes: 0,
      deferredStageGzipBytes: 0,
      studioGzipBytes: 0,
      limitBytes,
      ok: false,
    };
  }
  const entrySet = collectInitialEntryGraph(distDir);
  const allJsFiles = fs.readdirSync(astroDir).filter((f) => f.endsWith('.js'));
  let initialVisitorGzipBytes = 0;
  let deferredStageGzipBytes = 0;
  let studioGzipBytes = 0;
  let initialVisitorFiles = 0;

  for (const f of allJsFiles) {
    const full = path.resolve(astroDir, f);
    const gz = zlib.gzipSync(fs.readFileSync(full)).length;
    if (f.toLowerCase().includes('studio')) {
      studioGzipBytes += gz;
    } else if (entrySet.has(full)) {
      initialVisitorGzipBytes += gz;
      initialVisitorFiles += 1;
    } else {
      deferredStageGzipBytes += gz;
    }
  }

  return {
    initialVisitorFiles,
    initialVisitorGzipBytes,
    deferredStageGzipBytes,
    studioGzipBytes,
    limitBytes,
    ok: initialVisitorGzipBytes <= limitBytes,
  };
}

function routeSlug(route) {
  if (route === '/') return 'home';
  return route.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-') || 'home';
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const distDir = path.resolve(process.cwd(), 'dist');
  const outDir = path.resolve(process.cwd(), opts.out);
  fs.mkdirSync(outDir, { recursive: true });

  if (!fs.existsSync(distDir)) {
    throw new Error(`dist/ not found at ${distDir}. Run npm run build first.`);
  }

  const bundle = measureVisitorBundle(distDir);
  const { server, baseUrl } = await startStaticServer(distDir);
  const { browser, glBackend, webglRenderer, webglVendor, isHardwareGpu } = await launchWithBestGlBackend();

  const consoleErrors = [];
  const pageErrors = [];
  const viewportsReport = [];
  let telemetry1440 = null;

  try {
    for (const route of opts.routes) {
      const slug = routeSlug(route);
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({ viewport: vp });
        const page = await context.newPage();

        await page.addInitScript(() => {
          navigator.getGamepads = () => [];
          window.__skipLoading = true;
        });

        page.on('pageerror', (err) => pageErrors.push(`${vp.width}x${vp.height} ${route}: ${err.message}`));
        page.on('console', (msg) => {
          if (msg.type() === 'error') {
            consoleErrors.push(`${vp.width}x${vp.height} ${route}: ${msg.text()}`);
          }
        });

        await page.goto(`${baseUrl}${route}`, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => document.body.dataset.stage === 'ready', null, { timeout: 25_000 });
        await page.waitForFunction(() => document.querySelector('.loading') === null, null, { timeout: 10_000 }).catch(() => {});

        // Settle 3 animation frames + short paint delay
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
        await page.waitForTimeout(250);

        const metrics = await page.evaluate(() => {
          const overflowX = document.documentElement.scrollWidth - window.innerWidth;
          const fontLoaded = document.fonts.check('italic 900 48px "Be Vietnam Pro"');
          const hero = document.querySelector('canvas[data-hero]');
          const fx = document.querySelector('canvas[data-fx]');
          return {
            overflowX,
            fontLoaded,
            heroCanvas: hero ? { width: hero.width, height: hero.height } : null,
            fxCanvas: fx ? { width: fx.width, height: fx.height } : null,
          };
        });

        if (vp.width === 1440 && vp.height === 810 && !telemetry1440) {
          telemetry1440 = await page.evaluate(async () => {
            await new Promise((resolve) => {
              let warm = 0;
              const warmStep = () => {
                warm += 1;
                if (warm >= 30) resolve();
                else requestAnimationFrame(warmStep);
              };
              requestAnimationFrame(warmStep);
            });
            const deltas = [];
            await new Promise((resolve) => {
              let last = performance.now();
              let count = 0;
              const step = (now) => {
                deltas.push(now - last);
                last = now;
                count += 1;
                if (count >= 120) resolve();
                else requestAnimationFrame(step);
              };
              requestAnimationFrame((t) => {
                last = t;
                requestAnimationFrame(step);
              });
            });
            const sorted = [...deltas].sort((a, b) => a - b);
            const avgMs = deltas.reduce((a, b) => a + b, 0) / deltas.length;
            const p95Ms = sorted[Math.floor(sorted.length * 0.95)] ?? avgMs;
            const fps = +(1000 / avgMs).toFixed(2);
            const heroHandle = window.__hero ?? null;
            return {
              framesMeasured: deltas.length,
              fps,
              avgFrameMs: +avgMs.toFixed(2),
              p95FrameMs: +p95Ms.toFixed(2),
              hairDepthMs: heroHandle?.hairDepthMs ?? null,
              memory: heroHandle?.renderer?.info?.memory ?? heroHandle?.memory ?? null,
            };
          });
        }

        const filename = `${vp.width}x${vp.height}-${slug}.png`;
        const outPath = path.join(outDir, filename);
        await page.screenshot({ path: outPath, fullPage: true });

        viewportsReport.push({
          route,
          viewport: `${vp.width}x${vp.height}`,
          file: path.relative(process.cwd(), outPath),
          overflowX: metrics.overflowX,
          fontLoaded: metrics.fontLoaded,
          heroCanvas: metrics.heroCanvas,
          fxCanvas: metrics.fxCanvas,
        });

        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const allOverflowZero = viewportsReport.every((v) => v.overflowX === 0);
  const allFontsLoaded = viewportsReport.every((v) => v.fontLoaded === true);

  const summary = {
    phase: opts.phase,
    timestamp: new Date().toISOString(),
    glBackend,
    isHardwareGpu,
    webglRenderer,
    webglVendor,
    bundle,
    telemetry1440,
    checks: {
      allOverflowZero,
      allFontsLoaded,
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      fpsTarget55Met: telemetry1440 ? telemetry1440.fps >= 55 : false,
    },
    viewports: viewportsReport,
    consoleErrors,
    pageErrors,
  };

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
