import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Production domain falls back safely during local development.
// Set PUBLIC_SITE_URL in Vercel Production (e.g. https://printersurgeon.co.za).
const site = process.env.PUBLIC_SITE_URL || 'https://printersurgeon.co.za';

export default defineConfig({
  site,
  // Static-first rendering: all marketing pages compile to ultra-fast static HTML/CSS.
  // Individual API routes opt into serverless execution via `export const prerender = false`.
  output: 'static',
  adapter: vercel({
    webAnalytics: {
      enabled: false,
    },
  }),
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/api/'),
    }),
  ],
  image: {
    // Astro built-in sharp image optimization outputs responsive WebP/AVIF automatically.
    domains: [],
  },
  security: {
    checkOrigin: true,
  },
});
