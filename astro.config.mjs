import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

const indexable = process.env.INDEXABLE !== 'false';

export default defineConfig({
  site: 'https://vpnchecklist.com',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [mdx()],
  vite: {
    define: {
      __SITE_INDEXABLE__: JSON.stringify(indexable),
      __PROMO_ENABLED__: JSON.stringify(process.env.PROMO_ENABLED !== 'false'),
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
