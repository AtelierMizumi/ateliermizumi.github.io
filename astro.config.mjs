import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { satteri } from '@astrojs/markdown-satteri';
import { atelierDirectivesPlugin } from './src/lib/remark-directives.mjs';

export default defineConfig({
  site: process.env.SITE_URL || 'https://minhthuan.dev',
  trailingSlash: 'always',
  build: { format: 'directory' },
  markdown: {
    processor: satteri({
      mdastPlugins: [atelierDirectivesPlugin()],
    }),
  },
  integrations: [mdx()],
  devToolbar: { enabled: false },
});
