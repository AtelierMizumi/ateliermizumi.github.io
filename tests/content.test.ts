import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import { isPublished } from '../src/lib/published';

const ROOT = resolve(__dirname, '..');
const POSTS_DIR = join(ROOT, 'src/content/posts');
const PAGES_DIR = join(ROOT, 'src/content/pages');
const frontMatter = (file: string) => parse(readFileSync(file, 'utf8').split(/^---\s*$/m)[1]);

const ARCHIVED_COURSE_SLUGS = [
  'android-development-course-note.md',
  'computer-network.md',
  'fundamental-informatics.md',
  'linux-and-open-source-software-course.md',
];

describe('canonical src/content/posts/ collection', () => {
  const files = readdirSync(POSTS_DIR).filter((n) => n.endsWith('.md')).sort();

  it('stores all 16 canonical posts (12 published, 4 archived course notes as draft)', () => {
    expect(files).toHaveLength(16);
    expect(files).toContain('window-manager-typescript-state-to-rectangles.md');
    expect(files).toContain('btrfs-snapshots-with-btrfs-assistant.md');
    expect(files).toContain('atelier6k-chiec-keypad-dau-tien.md');
    expect(files).toContain('pipewire-clean-voice-mic-dorm-dsp.md');

    const drafts = files.filter((f) => frontMatter(join(POSTS_DIR, f)).draft === true);
    expect(drafts.sort()).toEqual(ARCHIVED_COURSE_SLUGS);
  });

  it('keeps title, parseable date, tags, lang, and contains zero Jekyll-only keys or kramdown attributes', () => {
    for (const f of files) {
      const text = readFileSync(join(POSTS_DIR, f), 'utf8');
      const fm = frontMatter(join(POSTS_DIR, f));
      expect(fm.title, f).toBeTruthy();
      expect(Number.isNaN(new Date(String(fm.date)).getTime()), `${f} date`).toBe(false);
      expect(Array.isArray(fm.tags), `${f} tags`).toBe(true);
      expect(fm.layout, f).toBeUndefined();
      expect(fm.comments, f).toBeUndefined();
      expect(fm.toc, f).toBeUndefined();
      expect(['vi', 'en', 'ja'], f).toContain(fm.lang);
      expect(text, `${f} kramdown`).not.toMatch(/^\{:\s/m);
    }
    const a6k = frontMatter(join(POSTS_DIR, 'atelier6k-chiec-keypad-dau-tien.md'));
    expect(a6k.series).toBe('atelier6k');
    expect(a6k.source_revision).toBe('rev0-kicad6');
    expect(a6k.lang).toBe('vi');
  });

  it('stores canonical /about/ page without external flaky badge URLs', () => {
    const aboutPath = join(PAGES_DIR, 'about.md');
    expect(existsSync(aboutPath)).toBe(true);
    const about = readFileSync(aboutPath, 'utf8');
    expect(about).not.toMatch(/capsule-render|github-readme-stats|osu-sig|buymeacoffee|imgur/i);
  });

  it('keeps post images referenced by markdown in public/assets/img/posts/', () => {
    expect(existsSync(join(ROOT, 'public/assets/img/posts/btrfs-asistant/btrfs-assistant.png'))).toBe(true);
    expect(existsSync(join(ROOT, 'public/assets/img/posts/jupyter/jupyter-greet-interface.png'))).toBe(true);
  });
});

describe('isPublished', () => {
  const base = { data: { draft: false } };
  it('includes a post dated 30 days in the future', () => {
    const future = new Date(Date.now() + 30 * 86400_000);
    expect(isPublished({ data: { draft: false, date: future } } as any)).toBe(true);
  });
  it('excludes only posts marked draft: true', () => {
    expect(isPublished(base as any)).toBe(true);
    expect(isPublished({ data: { draft: true } } as any)).toBe(false);
  });
});
