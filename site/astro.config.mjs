import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.SITE_URL || 'https://veravia.vercel.app',
  output: 'static',
  integrations: [sitemap()],
});
