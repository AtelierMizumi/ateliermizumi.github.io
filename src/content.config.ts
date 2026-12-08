import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    last_modified_at: z.coerce.date().optional(),
    description: z.string().optional(),
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    lang: z.enum(['vi', 'en', 'ja']).default('en'),
    draft: z.boolean().default(false),
    series: z.string().optional(),
    source_revision: z.string().optional(),
    verified_on: z.coerce.date().optional(),
    editorial_status: z.string().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string(), lang: z.enum(['vi', 'en']).default('en') }),
});

export const collections = { posts, pages };
