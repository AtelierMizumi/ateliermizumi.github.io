import type { APIContext } from 'astro';
import { publishedPosts, termSlug } from '../lib/posts';

export async function GET(context: APIContext) {
  const site = context.site!.toString().replace(/\/$/, '');
  const posts = await publishedPosts();
  const tags = new Set(posts.flatMap((p) => p.data.tags.map(termSlug)));
  const paths = [
    '/',
    '/journal/',
    '/projects/',
    '/portfolio/',
    '/music/',
    '/contact/',
    '/archives/',
    '/tags/',
    '/about/',
    ...posts.map((p) => `/posts/${p.id}/`),
    ...[...tags].map((t) => `/tags/${t}/`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n') + `\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
