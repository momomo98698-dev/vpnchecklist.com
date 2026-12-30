import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'matrix';
const root = process.cwd();
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const brands = JSON.parse(fs.readFileSync(path.join(root, 'src/data/public/brands.json'), 'utf-8'));
const clients = fs.existsSync(path.join(root, 'src/data/public/clients-enriched.json'))
  ? JSON.parse(fs.readFileSync(path.join(root, 'src/data/public/clients-enriched.json'), 'utf-8'))
  : [];

// Enumerate key canonical routes
const pages = [
  { pageId: 'HOME', url: '/', type: 'home', depth: 'S++', priority: 'P0', kw: 'VPN选购清单' },
  { pageId: 'A01', url: '/vpn-recommend/', type: 'topic', depth: 'S+', priority: 'P0', kw: 'VPN推荐' },
  { pageId: 'A02', url: '/airport-recommend/', type: 'topic', depth: 'S+', priority: 'P0', kw: '机场推荐' },
  { pageId: 'A03', url: '/compare/', type: 'tool', depth: 'T', priority: 'P0', kw: 'VPN对比' },
  { pageId: 'A04', url: '/pricing/', type: 'tool', depth: 'T', priority: 'P0', kw: 'VPN套餐价格' },
  { pageId: 'A05', url: '/monthly/', type: 'topic', depth: 'S', priority: 'P1', kw: 'VPN月付' },
  { pageId: 'A06', url: '/annual/', type: 'topic', depth: 'S', priority: 'P1', kw: 'VPN年付' },
  { pageId: 'A07', url: '/free-vs-paid/', type: 'topic', depth: 'S+', priority: 'P0', kw: '免费VPN与付费VPN' },
  { pageId: 'A08', url: '/methodology/', type: 'topic', depth: 'S', priority: 'P0', kw: 'VPN评测方法' },
  { pageId: 'B01', url: '/scenes/mobile/', type: 'scene', depth: 'S', priority: 'P0', kw: '手机VPN' },
  { pageId: 'B02', url: '/scenes/desktop/', type: 'scene', depth: 'S', priority: 'P0', kw: '电脑VPN' },
  { pageId: 'B03', url: '/scenes/multi-device/', type: 'scene', depth: 'A', priority: 'P1', kw: 'VPN多设备' },
  { pageId: 'B04', url: '/scenes/router/', type: 'scene', depth: 'S', priority: 'P1', kw: '路由器VPN' },
  { pageId: 'B05', url: '/scenes/remote-work/', type: 'scene', depth: 'A', priority: 'P1', kw: '远程办公VPN' },
  { pageId: 'B06', url: '/scenes/meeting/', type: 'scene', depth: 'A', priority: 'P1', kw: '视频会议网络' },
  { pageId: 'B07', url: '/scenes/streaming/', type: 'scene', depth: 'A', priority: 'P1', kw: '在线观影网络' },
  { pageId: 'B08', url: '/scenes/light-use/', type: 'scene', depth: 'A', priority: 'P1', kw: '轻度使用VPN' },
  { pageId: 'C01', url: '/guides/privacy/', type: 'guide', depth: 'S+', priority: 'P0', kw: 'VPN隐私政策' },
  { pageId: 'C02', url: '/guides/no-logs-audit/', type: 'guide', depth: 'S', priority: 'P0', kw: 'VPN日志审计' },
  { pageId: 'C03', url: '/clients/', type: 'hub', depth: 'A', priority: 'P0', kw: 'VPN客户端' },
  { pageId: 'C04', url: '/guides/connection-test/', type: 'guide', depth: 'S', priority: 'P0', kw: 'VPN连接测试' },
  { pageId: 'C05', url: '/guides/kill-switch/', type: 'guide', depth: 'S', priority: 'P1', kw: 'VPN断线保护' },
  { pageId: 'C06', url: '/guides/cancel-subscription/', type: 'guide', depth: 'S', priority: 'P0', kw: 'VPN取消订阅' },
  { pageId: 'C07', url: '/guides/refund/', type: 'guide', depth: 'S+', priority: 'P0', kw: 'VPN退款条件' },
  { pageId: 'C08', url: '/guides/subscription-channels/', type: 'guide', depth: 'A', priority: 'P0', kw: 'VPN订阅渠道' },
  { pageId: 'PILLAR', url: '/research/vpn-buying-checklist/', type: 'pillar', depth: 'S++', priority: 'P0', kw: 'VPN选购与试用完整清单' },
  { pageId: 'RES01', url: '/research/transparency-study/', type: 'research', depth: 'S+', priority: 'P0', kw: 'VPN消费条件透明度' },
  { pageId: 'RES02', url: '/research/trial-and-refund-study/', type: 'research', depth: 'S', priority: 'P1', kw: 'VPN免费试用与退款保证' },
  { pageId: 'RES03', url: '/research/multi-device-study/', type: 'research', depth: 'S', priority: 'P1', kw: 'VPN多设备连接测试' },
  ...clients.map((c) => ({
    pageId: c.clientId, url: c.canonicalPath, type: 'client', depth: 'A', priority: 'P1', kw: c.primaryQuestion,
  })),
  ...brands.map((b) => ({
    pageId: b.brandId, url: b.canonicalPath, type: 'brand', depth: b.brandId === 'JC-001' ? 'S' : 'B', priority: b.brandId === 'JC-001' ? 'P0' : 'P2', kw: `${b.name} 套餐与条款`,
  })),
];

if (mode === 'matrix') {
  fs.writeFileSync(path.join(reportsDir, 'PAGE-KEYWORD-MATRIX.json'), JSON.stringify({ generatedAt: '2026-12-30', count: pages.length, pages }, null, 2), 'utf-8');
  fs.writeFileSync(path.join(reportsDir, 'PAGE-DEPTH-MANIFEST.json'), JSON.stringify({
    generatedAt: '2026-12-30',
    byDepth: pages.reduce((acc, p) => { acc[p.depth] = (acc[p.depth] || 0) + 1; return acc; }, {}),
  }, null, 2), 'utf-8');
  console.log(`[pages:matrix] Wrote ${pages.length} mapped pages.`);
} else {
  fs.writeFileSync(path.join(reportsDir, 'PAGE-UPGRADE-QUEUE.json'), JSON.stringify({
    generatedAt: '2026-12-30',
    queue: [
      { priority: 'P0', target: '/research/multi-device-study/', action: '待获得授权多设备测试环境后补齐真实测速数据' },
      { priority: 'P1', target: '/brands/', action: '待商家实时页面核验后补充续费价、退款链接与隐私政策' },
      { priority: 'P1', target: '/vpn-recommend/', action: '待取得国际VPN品牌授权资料后扩展独立产品档案' },
      { priority: 'P2', target: '候选专题', action: 'VPN历史价格序列、审计季度追踪与家庭订阅研究暂未纳入导航' },
    ],
  }, null, 2), 'utf-8');
  console.log('[pages:upgrade-plan] Wrote PAGE-UPGRADE-QUEUE.json');
}
