import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

const SITE = resolve(__dirname, '..');
const DIST = join(SITE, 'dist');
const POSTS_DIR = join(SITE, 'src/content/posts');

const POST_FILES = readdirSync(POSTS_DIR).filter((n) => n.endsWith('.md')).sort();
const PUBLISHED_SLUGS = POST_FILES
  .filter((n) => parse(readFileSync(join(POSTS_DIR, n), 'utf8').split(/^---\s*$/m)[1]).draft !== true)
  .map((n) => n.replace(/\.md$/, ''));
const DRAFT_SLUGS = POST_FILES
  .filter((n) => parse(readFileSync(join(POSTS_DIR, n), 'utf8').split(/^---\s*$/m)[1]).draft === true)
  .map((n) => n.replace(/\.md$/, ''));

const html = (p: string) => readFileSync(join(DIST, p, 'index.html'), 'utf8');

beforeAll(() => {
  execFileSync('npm', ['run', 'build'], { cwd: SITE, stdio: 'pipe' });
}, 180_000);

describe('URL contract', () => {
  it('serves every published post at /posts/<slug>/ and omits drafted legacy course notes', () => {
    expect(PUBLISHED_SLUGS).toHaveLength(11);
    expect(DRAFT_SLUGS).toHaveLength(4);
    for (const s of PUBLISHED_SLUGS) {
      expect(existsSync(join(DIST, 'posts', s, 'index.html')), s).toBe(true);
    }
    for (const d of DRAFT_SLUGS) {
      expect(existsSync(join(DIST, 'posts', d, 'index.html')), d).toBe(false);
    }
  });

  it('renders remark-directives callouts, SeriesNav and Atelier6K spoke links on the Atelier6K devlog post', () => {
    const page = html('posts/atelier6k-chiec-keypad-dau-tien');
    expect(page).toContain('lang="vi"');
    expect(page).toContain('<aside class="ds-callout ds-callout--tip" data-label="TL;DR">');
    expect(page).toContain('<aside class="ds-callout" data-label="Ghi chú">');
    expect(page).toContain('<aside class="ds-callout ds-callout--warn" data-label="Lưu ý">');
    expect(page).not.toContain(':::tldr');
    expect(page).not.toContain(':::callout');
    expect(page).toContain('data-series-nav="atelier6k"');
    expect(page).toContain('/atelier-keypad/#rev0');
    expect(page).toContain('/atelier-keypad/#rev1');
    expect(page).toContain('/atelier-keypad/#rev2');
    expect(page).toContain('/atelier-keypad/?lang=ja#rev2');
  });

  it('renders the post title and language into the page', () => {
    const page = html('posts/window-manager-typescript-state-to-rectangles');
    expect(page).toContain('lang="vi"');
    expect(page).toContain('Window manager bằng TypeScript');
  });

  it('serves the Atom feed, the sitemap at /sitemap.xml and the CNAME', () => {
    const feed = readFileSync(join(DIST, 'feed.xml'), 'utf8');
    expect(feed).toContain('http://www.w3.org/2005/Atom');
    expect((feed.match(/<entry>/g) ?? []).length).toBe(5);
    expect(feed).toContain('<id>https://minhthuan.dev/posts/osu-beatmap-offline-cache-freshness/</id>');
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<loc>https://minhthuan.dev/projects/</loc>');
    expect(sitemap).toContain('<loc>https://minhthuan.dev/journal/</loc>');
    for (const s of PUBLISHED_SLUGS) expect(sitemap, s).toContain(`<loc>https://minhthuan.dev/posts/${s}/</loc>`);
    expect(readFileSync(join(DIST, 'CNAME'), 'utf8').trim()).toBe('blog.minhthuan.dev');
  });

  it('serves /archives/, /tags/, one /tags/<tag>/ and /about/', () => {
    expect(html('archives')).toContain('2026');
    expect(html('tags')).toContain('typescript');
    expect(html('tags/typescript')).toContain('window-manager-typescript-state-to-rectangles');
    expect(existsSync(join(DIST, 'about/index.html'))).toBe(true);
  });

  it('redirects /categories/<name>/ and /categories/ to the archive instead of 404', () => {
    expect(html('categories/linux')).toMatch(/http-equiv="refresh"[^>]*\/archives\/\?c=linux/);
    expect(html('categories')).toMatch(/http-equiv="refresh"[^>]*\/archives\//);
  });

  it('ships the images the posts reference and zero legacy download blobs', () => {
    expect(existsSync(join(DIST, 'assets/img/posts/btrfs-asistant/btrfs-assistant.png'))).toBe(true);
    expect(existsSync(join(DIST, 'assets/download'))).toBe(false);
  });
});
