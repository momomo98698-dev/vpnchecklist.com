import type { APIRoute } from 'astro';
import { SITE_CONFIG, isIndexable } from '@/lib/site-config';

export const GET: APIRoute = () => {
  const indexable = isIndexable();
  const body = indexable
    ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE_CONFIG.siteUrl}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
