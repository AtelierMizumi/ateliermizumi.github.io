import type { APIContext } from 'astro';
import { publishedPosts } from '../lib/posts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Jekyll's feed shows the latest 5 posts; keep that so feed readers do not see old posts as new.
const LIMIT = 5;

/** Atom with `<id>` = the post URL, the same shape as the live jekyll-feed (reader dedupe keeps working). */
export async function GET(context: APIContext) {
  const site = context.site!.toString().replace(/\/$/, '');
  const posts = (await publishedPosts()).slice(0, LIMIT);
  const updated = (posts[0]?.data.last_modified_at ?? posts[0]?.data.date ?? new Date()).toISOString();
  const entries = posts.map((p) => {
    const url = `${site}/posts/${p.id}/`;
    return `<entry><title>${esc(p.data.title)}</title><link href="${url}" rel="alternate" type="text/html"/>` +
      `<published>${p.data.date.toISOString()}</published><updated>${(p.data.last_modified_at ?? p.data.date).toISOString()}</updated>` +
      `<id>${url}</id><summary>${esc(p.data.description ?? '')}</summary><author><name>Minh Thuan</name></author></entry>`;
  }).join('\n');
  const body = `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">` +
    `<id>${site}/</id><title>thuanc177's blog</title><updated>${updated}</updated>` +
    `<link rel="self" type="application/atom+xml" href="${site}/feed.xml"/><link rel="alternate" type="text/html" href="${site}/"/>\n${entries}\n</feed>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
}
