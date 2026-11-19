import { describe, it, expect } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
// @ts-expect-error plain .mjs module
import { portPosts, slugFromFilename } from '../scripts/port-posts.mjs';
import { isPublished } from '../src/lib/published';

const REPO = resolve(__dirname, '../..');
const frontMatter = (file: string) => parse(readFileSync(file, 'utf8').split(/^---\s*$/m)[1]);

describe('slugFromFilename', () => {
  it('drops the date prefix and extension (Chirpy permalink /posts/:title/)', () => {
    expect(slugFromFilename('2026-11-10-window-manager-typescript-state-to-rectangles.md'))
      .toBe('window-manager-typescript-state-to-rectangles');
    expect(slugFromFilename('2025-01-09-computer-network.md')).toBe('computer-network');
  });
});

describe('portPosts on the real _posts', () => {
  const out = mkdtempSync(join(tmpdir(), 'posts-'));
  const res = portPosts({ srcDir: join(REPO, '_posts'), destDir: out, assetsSrc: join(REPO, 'assets/img/posts'), assetsDest: mkdtempSync(join(tmpdir(), 'assets-')) });

  it('ports all 14 posts under their Chirpy slugs', () => {
    const files = readdirSync(out).sort();
    expect(files).toHaveLength(14);
    expect(files).toContain('window-manager-typescript-state-to-rectangles.md');
    expect(files).toContain('btrfs-snapshots-with-btrfs-assistant.md');
    expect(res.ported).toBe(14);
  });

  it('keeps title, a parseable date, tags and categories; drops Jekyll-only keys', () => {
    for (const f of readdirSync(out)) {
      const fm = frontMatter(join(out, f));
      expect(fm.title, f).toBeTruthy();
      expect(Number.isNaN(new Date(String(fm.date)).getTime()), `${f} date`).toBe(false);
      expect(Array.isArray(fm.tags), `${f} tags`).toBe(true);
      expect(fm.layout, f).toBeUndefined();
      expect(fm.comments, f).toBeUndefined();
      expect(['vi', 'en'], f).toContain(fm.lang);
    }
  });

  it('maps kramdown prompt attributes to a comment and leaves none behind', () => {
    const body = readFileSync(join(out, 'btrfs-snapshots-with-btrfs-assistant.md'), 'utf8');
    expect(body).not.toMatch(/^\{:\s/m);
    expect(body).toContain('<!-- prompt: warning -->');
  });

  it('copies the images the posts reference', () => {
    expect(res.assets).toBeGreaterThanOrEqual(6);
  });
});

describe('isPublished', () => {
  const base = { data: { draft: false } };
  it('includes a post dated 30 days in the future (Jekyll future:true parity)', () => {
    const future = new Date(Date.now() + 30 * 86400_000);
    expect(isPublished({ data: { draft: false, date: future } } as any)).toBe(true);
  });
  it('excludes only posts marked draft: true', () => {
    expect(isPublished(base as any)).toBe(true);
    expect(isPublished({ data: { draft: true } } as any)).toBe(false);
  });
});
