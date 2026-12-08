import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SITE = resolve(__dirname, '..');
const DIST = join(SITE, 'dist');
const SLUGS = readdirSync(join(SITE, '../_posts')).filter((n) => n.endsWith('.md'))
  .map((n) => n.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, ''));
const html = (p: string) => readFileSync(join(DIST, p, 'index.html'), 'utf8');

beforeAll(() => {
  execFileSync('npm', ['run', 'build'], { cwd: SITE, stdio: 'pipe' }); // runs the prebuild port, like a fresh clone
}, 180_000);

describe('URL contract', () => {
  it('serves every post at /posts/<slug>/', () => {
    expect(SLUGS).toHaveLength(15);
    for (const s of SLUGS) expect(existsSync(join(DIST, 'posts', s, 'index.html')), s).toBe(true);
  });

  it('renders SeriesNav and Atelier6K spoke links on the Atelier6K devlog post', () => {
    const page = html('posts/atelier6k-chiec-keypad-dau-tien');
    expect(page).toContain('lang="vi"');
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
    expect((feed.match(/<entry>/g) ?? []).length).toBe(5); // same limit as the live jekyll-feed
    expect(feed).toContain('<id>https://minhthuan.dev/posts/osu-beatmap-offline-cache-freshness/</id>');
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<loc>https://minhthuan.dev/projects/</loc>');
    expect(sitemap).toContain('<loc>https://minhthuan.dev/journal/</loc>');
    for (const s of SLUGS) expect(sitemap, s).toContain(`<loc>https://minhthuan.dev/posts/${s}/</loc>`);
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

  it('ships the images the posts reference', () => {
    expect(existsSync(join(DIST, 'assets/img/posts/btrfs-asistant/btrfs-assistant.png'))).toBe(true);
  });
});
