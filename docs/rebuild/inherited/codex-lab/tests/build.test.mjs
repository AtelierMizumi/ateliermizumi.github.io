import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { lab, post, project, serve, setup } from './browser.mjs';

const routes = [
  ['', 'Midnight Atelier', 'MidnightAtelier'],
  ['archives/', 'Archive · Midnight Atelier', 'Archive'],
  [project, 'mizu-l2d · Midnight Atelier', 'mizu-l2d'],
  [post, 'Window manager bằng TypeScript: khi ba cửa sổ thành sáu cái không nằm trong vùng dùng · Midnight Atelier', 'Window manager bằng TypeScript: khi ba cửa sổ thành sáu cái không nằm trong vùng dùng'],
  ['about/', 'About · Midnight Atelier', 'About'],
];

test('the independent static host returns five native HTML entries and a real 404', async t => {
  const server = await serve(true);
  t.after(server.close);
  for (const [route, title, heading] of routes) {
    const response = await fetch(new URL(route, server.base));
    assert.equal(response.status, 200, route || '/');
    const html = await response.text();
    assert.ok(html.includes(`<title>${title}</title>`), route);
    assert.match(html, /<main id="content"/);
    assert.ok(html.replace(/<[^>]*>/g, '').includes(heading));
  }
  assert.equal((await fetch(new URL('path-that-does-not-exist/', server.base))).status, 404);
  assert.equal((await fetch(new URL('menu.webm', server.base))).status, 404);
});

test('distribution matches the five entries and the local-demo asset allowlist', async () => {
  const dist = resolve(lab, 'dist-companion');
  const manifest = JSON.parse(await readFile(resolve(dist, '.vite/manifest.json'), 'utf8'));
  const allFiles = (await readdir(dist, { recursive: true, withFileTypes: true }))
    .filter(item => item.isFile()).map(file => resolve(file.parentPath, file.name).slice(dist.length + 1));
  const allowedEntries = new Set(routes.map(([route]) => `${route}index.html`));
  const licenses = new Set(['bevietnampro', 'instrumentserif', 'jetbrainsmono'].map(name => `credits/${name}-OFL.txt`));
  assert.ok(allFiles.length > 25);
  for (const file of allFiles) {
    if (allowedEntries.has(file) || licenses.has(file) || file === '.vite/manifest.json') continue;
    assert.match(file, /^assets\/(?:[\w-]+\.(?:js|css)|[\w-]+\.woff2|(?:Alicia|Twist)-[\w-]+\.vrm|nocturne-[\w-]+\.wav|(?:architecture|telemetry|(?:twist|alicia)-(?:tide|dusk)-(?:about|archive|article(?:-portrait)?|home|listening(?:-portrait)?|projects))-[\w-]{8}\.webp)$/);
  }
  const entries = new Map();
  for (const [route] of routes) {
    const html = await readFile(resolve(dist, `${route}index.html`), 'utf8');
    const src = html.match(/<script type="module"[^>]+src="([^"]+)"/)?.[1];
    assert.ok(src, route);
    const modulePath = new URL(src, `https://test.invalid/${route}`).pathname.slice(1);
    const key = Object.keys(manifest).find(key => manifest[key].file === modulePath);
    assert.ok(key, modulePath);
    entries.set(route, key);
  }
  const initial = new Set();
  function visit(key) {
    const module = manifest[key];
    assert.ok(module, key);
    if (initial.has(module.file)) return;
    initial.add(module.file);
    for (const child of module.imports ?? []) visit(child);
  }
  visit(entries.get(post));
  const scene = manifest['../character-scene.js'];
  assert.ok(scene?.isDynamicEntry);
  assert.ok(!initial.has(scene.file));
  assert.ok(![...initial].some(file => /character-scene|three|vrm/i.test(file)));
  for (const file of initial) assert.ok((await stat(resolve(dist, file))).size > 0);
  assert.ok(manifest[entries.get(post)].dynamicImports?.includes('../character-scene.js'));
});

test('all five page entries and links remain readable with JavaScript disabled on the static host', { skip: !process.env.COMPANION_STATIC }, async t => {
  const { page, url } = await setup(t, { javaScriptEnabled: false });
  for (const [route, title, heading] of routes) {
    await page.goto(url(route));
    assert.equal(await page.title(), title);
    assert.equal(await page.locator('main h1').textContent(), heading);
    assert.equal(await page.locator('canvas').count(), 0);
  }
  await page.getByRole('link', { name: 'Archive', exact: true }).click();
  await page.locator('main').getByRole('link', { name: /window manager bằng typescript/i }).click();
  assert.equal(page.url(), url(post));
  await page.reload();
  assert.equal(await page.locator('article h2').count(), 7);
  await page.goBack();
  assert.equal(page.url(), url('archives/'));
  await page.goForward();
  assert.equal(page.url(), url(post));
});

test('external links use a native document navigation', async t => {
  const { page, url } = await setup(t);
  await page.route('https://github.com/AtelierMizumi/mizu-l2d', route =>
    route.fulfill({ body: '<h1>External document</h1>', contentType: 'text/html' }));
  await page.goto(url(project));
  await page.getByRole('link', { name: /mã nguồn mizu-l2d/i }).click();
  assert.equal(page.url(), 'https://github.com/AtelierMizumi/mizu-l2d');
  assert.equal(await page.getByRole('heading', { name: 'External document' }).count(), 1);
});

test('the static preview serves audio byte ranges for playback and seeks', async t => {
  const server = await serve(true);
  t.after(server.close);
  const manifest = JSON.parse(await readFile(resolve(lab, 'dist-companion/.vite/manifest.json'), 'utf8'));
  const path = manifest['nocturne.wav'].file;
  const response = await fetch(new URL(path, server.base), { headers: { Range: 'bytes=32-63' } });
  assert.equal(response.status, 206);
  const wav = await readFile(resolve(lab, 'dist-companion', path));
  assert.equal(response.headers.get('content-range'), `bytes 32-63/${wav.length}`);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), wav.subarray(32, 64));
});
