// Vendors atelier-ds/dist into src/vendor/atelier-ds so CI builds do not need ~/Projects.
// Refuses a dirty source tree (the vendored VERSION must match committed code) unless --allow-dirty.
import { existsSync, mkdirSync, cpSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function syncDs({ src, dest, allowDirty = false }) {
  const dist = join(src, 'dist');
  if (!existsSync(dist)) throw new Error(`atelier-ds dist is missing: ${dist}`);
  const git = (...a) => execFileSync('git', ['-C', src, ...a], { encoding: 'utf8' }).trim();
  const dirty = git('status', '--porcelain');
  if (dirty && !allowDirty) {
    throw new Error(`atelier-ds has uncommitted changes (commit them or pass --allow-dirty):\n${dirty}`);
  }
  const commit = git('rev-parse', '--short', 'HEAD');
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  cpSync(dist, dest, { recursive: true });
  writeFileSync(join(dest, 'SOURCE'), `atelier-ds@${commit}${dirty ? ' (dirty)' : ''}\n`);
  return { commit, dirty: Boolean(dirty) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const src = process.env.ATELIER_DS_SRC ?? join(homedir(), 'Projects/Tools/atelier-ds');
  const dest = resolve(fileURLToPath(new URL('../src/vendor/atelier-ds', import.meta.url)));
  try {
    const r = syncDs({ src, dest, allowDirty: process.argv.includes('--allow-dirty') });
    console.log(`vendored atelier-ds@${r.commit}${r.dirty ? ' (dirty)' : ''} -> ${dest}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
