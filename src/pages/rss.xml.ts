import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '@/lib/site-config';

const items = [
  { title: 'VPN选购与试用完整清单（万字支柱）', link: '/research/vpn-buying-checklist/', desc: '17章系统检查指南，涵盖需求、隐私、审计、续费、退款与个人试用记录。', date: 'Wed, 30 Dec 2026 06:00:00 GMT' },
  { title: 'VPN及机场消费条件透明度研究（79家样本）', link: '/research/transparency-study/', desc: '基于授权数据库79家档案、9项适用消费字段的可复算资料完整度分析。', date: 'Sun, 27 Dec 2026 06:00:00 GMT' },
  { title: '免费套餐、限时试用与退款保证分类研究', link: '/research/trial-and-refund-study/', desc: '严格区分四类机制与官网、Apple、Google Play 官方渠道规则。', date: 'Wed, 30 Dec 2026 05:00:00 GMT' },
  { title: 'Apple 与 Google Play 订阅取消及退款核对指南', link: '/articles/apple-subscription-management/', desc: '官方入口分流与“取消自动续费≠退款成功”核查步骤。', date: 'Wed, 30 Dec 2026 04:00:00 GMT' },
];

export const GET: APIRoute = () => {
  const xmlItems = items
    .map(
      (i) =>
        `    <item>\n      <title>${i.title}</title>\n      <link>${SITE_CONFIG.siteUrl}${i.link}</link>\n      <guid>${SITE_CONFIG.siteUrl}${i.link}</guid>\n      <pubDate>${i.date}</pubDate>\n      <description>${i.desc}</description>\n    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${SITE_CONFIG.zhBrand}</title>\n    <link>${SITE_CONFIG.siteUrl}/</link>\n    <description>${SITE_CONFIG.heroDescription}</description>\n    <language>zh-CN</language>\n${xmlItems}\n  </channel>\n</rss>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
