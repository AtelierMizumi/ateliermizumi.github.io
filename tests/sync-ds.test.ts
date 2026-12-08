import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
// @ts-expect-error plain .mjs module
import { syncDs } from '../scripts/sync-ds.mjs';

const git = (cwd: string, ...a: string[]) => execFileSync('git', a, { cwd, stdio: 'pipe' });

function makeSource(): string {
  const src = mkdtempSync(join(tmpdir(), 'ds-src-'));
  git(src, 'init', '-q'); git(src, 'config', 'user.email', 't@t'); git(src, 'config', 'user.name', 't');
  mkdirSync(join(src, 'dist/js'), { recursive: true });
  writeFileSync(join(src, 'dist/atelier-ds.css'), 'body{}');
  writeFileSync(join(src, 'dist/tokens.json'), '{"version":"0.1.0"}');
  writeFileSync(join(src, 'dist/VERSION'), '0.1.0\n');
  writeFileSync(join(src, 'dist/js/ambient.js'), 'export {}');
  git(src, 'add', '.'); git(src, 'commit', '-q', '-m', 'init');
  return src;
}

describe('syncDs', () => {
  let src: string, dest: string;
  beforeEach(() => { src = makeSource(); dest = mkdtempSync(join(tmpdir(), 'ds-dest-')); });

  it('copies css, tokens, js and VERSION from a clean source and records the commit', () => {
    const r = syncDs({ src, dest });
    for (const f of ['atelier-ds.css', 'tokens.json', 'VERSION', 'js/ambient.js']) expect(existsSync(join(dest, f)), f).toBe(true);
    expect(readFileSync(join(dest, 'VERSION'), 'utf8')).toBe(readFileSync(join(src, 'dist/VERSION'), 'utf8'));
    expect(r.commit).toMatch(/^[0-9a-f]{7,}$/);
    expect(readFileSync(join(dest, 'SOURCE'), 'utf8')).toContain(r.commit);
  });

  it('refuses a dirty source tree unless allowDirty is set', () => {
    writeFileSync(join(src, 'dist/atelier-ds.css'), 'body{color:red}');
    expect(() => syncDs({ src, dest })).toThrow(/uncommitted/i);
    expect(existsSync(join(dest, 'atelier-ds.css'))).toBe(false);
    expect(() => syncDs({ src, dest, allowDirty: true })).not.toThrow();
  });

  it('fails clearly when the source dist folder is missing', () => {
    expect(() => syncDs({ src: join(tmpdir(), 'no-such-ds-dir'), dest })).toThrow(/missing/i);
  });
});
