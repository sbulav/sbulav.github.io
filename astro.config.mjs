import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import rehypeDemoteHeadings from './src/lib/rehypeDemoteHeadings';

// Legacy Jekyll pagination URLs (/page2 ... /page20) -> /page/N/
const legacyPageRedirects = Object.fromEntries(
  Array.from({ length: 19 }, (_, i) => [`/page${i + 2}`, `/page/${i + 2}/`])
);

export default defineConfig({
  site: 'https://sbulav.github.io',
  output: 'static',
  // Dynamic PNG endpoints need extension-only URLs in the dev server.
  trailingSlash: process.env.NODE_ENV === 'development' ? 'ignore' : 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    rehypePlugins: [rehypeDemoteHeadings],
    shikiConfig: {
      // One set of semantic tokens for every palette, including live previews.
      theme: 'css-variables',
      wrap: true,
    },
  },
  redirects: legacyPageRedirects,
});
