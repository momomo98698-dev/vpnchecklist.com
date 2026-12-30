import type { APIRoute } from 'astro';
import { SITE_CONFIG, isIndexable } from '@/lib/site-config';
import { TOPICS_REGISTRY } from '@/lib/topics-registry';
import brandsData from '@/data/public/brands.json';
import clientsData from '@/data/public/clients-enriched.json';

export const GET: APIRoute = () => {
  if (!isIndexable()) {
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n`,
      { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
    );
  }

  const staticEntries: Array<{ path: string; lastmod: string }> = [
    { path: '/', lastmod: SITE_CONFIG.buildDate },
    { path: '/brands/', lastmod: SITE_CONFIG.dataConfirmedOn },
    { path: '/reviews/', lastmod: SITE_CONFIG.dataConfirmedOn },
    { path: '/tools/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/trial-checklist/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/trial-notes/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/cost/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/refund-check/', lastmod: SITE_CONFIG.buildDate },
    { path: '/research/', lastmod: SITE_CONFIG.buildDate },
    { path: '/research/vpn-buying-checklist/', lastmod: SITE_CONFIG.buildDate },
    { path: '/research/transparency-study/', lastmod: SITE_CONFIG.dataConfirmedOn },
    { path: '/research/trial-and-refund-study/', lastmod: SITE_CONFIG.buildDate },
    { path: '/research/multi-device-study/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/apple-subscription-management/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/google-play-refund-guide/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/vpn-renewal-price-trap/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/vpn-vs-airport-vs-proxy/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/monthly-vs-annual-math/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/free-vpn-risks-and-limits/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/how-to-read-audit-reports/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/latency-jitter-packet-loss/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/airport-plan-real-cost/', lastmod: SITE_CONFIG.dataConfirmedOn },
    { path: '/articles/airport-refund-and-quota-rules/', lastmod: SITE_CONFIG.dataConfirmedOn },
    { path: '/articles/trial-decision-framework/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/personal-trial-record-template/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/airport-trial-checklist/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/traffic-multiplier-and-billing/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/vpn-free-trial-vs-money-back/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/credit-card-chargeback-vs-refund/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/family-and-multi-device-limits/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/openwrt-router-vpn-compatibility/', lastmod: SITE_CONFIG.buildDate },
    { path: '/about/', lastmod: SITE_CONFIG.buildDate },
    { path: '/contact/', lastmod: SITE_CONFIG.buildDate },
    { path: '/privacy/', lastmod: SITE_CONFIG.buildDate },
    { path: '/editorial-policy/', lastmod: SITE_CONFIG.buildDate },
    { path: '/disclosure/', lastmod: SITE_CONFIG.buildDate },
    { path: '/sitemap/', lastmod: SITE_CONFIG.buildDate },
  ];

  const topicEntries = TOPICS_REGISTRY.map((t) => ({
    path: t.canonicalUrl,
    lastmod: t.canonicalUrl === '/pricing/' || t.canonicalUrl === '/airport-recommend/' ? SITE_CONFIG.dataConfirmedOn : SITE_CONFIG.buildDate,
  }));

  const brandEntries = brandsData.map((b) => ({
    path: b.canonicalPath,
    lastmod: b.confirmedOn,
  }));

  const clientEntries = clientsData.map((c) => ({
    path: c.canonicalPath,
    lastmod: c.verifiedOn,
  }));

  const dedup = new Map<string, string>();
  for (const e of [...staticEntries, ...topicEntries, ...brandEntries, ...clientEntries]) {
    if (e.path === '/search/' || e.path === '/404.html') continue;
    dedup.set(e.path, e.lastmod);
  }

  const urls = Array.from(dedup.entries())
    .map(([p, lm]) => `  <url><loc>${SITE_CONFIG.siteUrl}${p}</loc><lastmod>${lm}</lastmod></url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
