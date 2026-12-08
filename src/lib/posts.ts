import { getCollection } from 'astro:content';

import { isPublished } from './published';
export { isPublished };

export async function publishedPosts() {
  const all = (await getCollection('posts')).filter(isPublished);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Same slug rule as Chirpy for tags/categories: lowercase, spaces to hyphens. */
export const termSlug = (t: string) => t.trim().toLowerCase().replace(/\s+/g, '-');
