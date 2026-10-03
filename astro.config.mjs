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
  trailingSlash: 'always',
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
      themes: {
        light: 'github-light',
        dark: 'github-dark-default',
      },
      wrap: true,
    },
  },
  redirects: legacyPageRedirects,
});
