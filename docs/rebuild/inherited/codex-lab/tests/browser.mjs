import { once } from 'node:events';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer as createVite } from 'vite';

export const lab = fileURLToPath(new URL('../', import.meta.url));
export const post = 'posts/window-manager-typescript-state-to-rectangles/';
export const project = 'projects/mizu-l2d/';
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.wav': 'audio/wav',
  '.woff2': 'font/woff2', '.vrm': 'model/gltf-binary', '.json': 'application/json',
};

export async function serve(staticBuild = Boolean(process.env.COMPANION_STATIC)) {
  if (!staticBuild) {
    const vite = await createVite({
      root: lab, configFile: false, logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    });
    await vite.listen();
    const { port } = vite.httpServer.address();
    return { base: `http://127.0.0.1:${port}/listening/`, close: () => vite.close() };
  }

  const root = resolve(lab, 'dist-companion');
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      let path = resolve(root, '.' + pathname);
      if (path !== root && !path.startsWith(root + sep)) throw new Error('Outside site');
      if ((await stat(path)).isDirectory()) path = resolve(path, 'index.html');
      const info = await stat(path);
      if (!info.isFile()) throw new Error('Missing file');
      let start = 0;
      let end = info.size - 1;
      let status = 200;
      const headers = {
        'Content-Type': types[extname(path)] ?? 'application/octet-stream',
        'Accept-Ranges': 'bytes',
      };
      if (request.headers.range) {
        const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
        if (range && range[1]) {
          start = Number(range[1]);
          if (range[2]) end = Math.min(end, Number(range[2]));
        } else if (range?.[2]) {
          start = Math.max(0, info.size - Number(range[2]));
        } else {
          start = -1;
        }
        if (start < 0 || start > end) {
          response.writeHead(416, { 'Content-Range': `bytes */${info.size}` }).end();
          return;
        }
        status = 206;
        headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
      }
      headers['Content-Length'] = end - start + 1;
      response.writeHead(status, headers);
      if (request.method === 'HEAD' || !headers['Content-Length']) {
        response.end();
        return;
      }
      const file = createReadStream(path, { start, end });
      file.on('error', () => response.destroy());
      response.on('close', () => file.destroy());
      file.pipe(response);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    base: `http://127.0.0.1:${server.address().port}/`,
    close: () => new Promise((done, reject) => server.close(error => error ? reject(error) : done())),
  };
}

export async function setup(t, context = {}, flags = []) {
  const server = await serve();
  t.after(server.close);
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable',
    args: ['--mute-audio', '--enable-unsafe-swiftshader', ...flags],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce', ...context });
  page.setDefaultTimeout(4500);
  const url = (path = '') => new URL(path, server.base).href;
  await fetch(url());
  return { ...server, browser, page, url };
}
