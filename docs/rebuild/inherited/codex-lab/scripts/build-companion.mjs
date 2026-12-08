import { access, copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const lab = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(lab, 'listening');
const outDir = resolve(lab, 'dist-companion');
let existing = false;
try {
  await access(outDir);
  existing = true;
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (existing) {
  await access(resolve(outDir, '.vite/manifest.json')).catch(() => {
    throw new Error(`Directory has no companion build manifest: ${outDir}`);
  });
}

const routes = ['', 'archives/', 'projects/mizu-l2d/', 'posts/window-manager-typescript-state-to-rectangles/', 'about/'];
await build({
  configFile: false,
  root,
  base: './',
  assetsInclude: ['**/*.vrm'],
  publicDir: false,
  build: {
    outDir,
    emptyOutDir: existing,
    assetsInlineLimit: 0,
    manifest: true,
    rolldownOptions: {
      input: routes.map(route => resolve(root, route + 'index.html')),
    },
  },
});

const credits = resolve(outDir, 'credits');
await mkdir(credits, { recursive: true });
for (const font of ['bevietnampro', 'instrumentserif', 'jetbrainsmono']) {
  const name = `${font}-OFL.txt`;
  await copyFile(resolve(root, 'fonts', name), resolve(credits, name));
}
