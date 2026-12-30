import type { APIRoute } from 'astro';
import { absolute } from '../lib/paths';

export const GET: APIRoute = () => {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /render/',
    'Disallow: /prospeccion/',
    '',
    `Sitemap: ${absolute('/sitemap-index.xml')}`,
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
