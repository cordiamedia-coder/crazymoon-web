import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const isVercel = Boolean(process.env.VERCEL);
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
const site =
  process.env.PUBLIC_SITE_URL ??
  (vercelHost ? `https://${vercelHost}` : 'https://cordiamedia-coder.github.io');
const rawBase = process.env.PUBLIC_BASE ?? (isVercel ? '/' : '/crazymoon-web');
const base = rawBase.startsWith('/') ? rawBase : `/${rawBase}`;

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({ filter: (page) => !page.includes('/render/') })],
});
