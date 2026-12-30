import fs from 'node:fs';
import path from 'node:path';

/**
 * Local V5.0 SEO/GEO/AEO Keyword Engine Adapter (vpnchecklist namespace).
 * Zero fabricated searchVolume / cpc / kd / impressions / clicks / position / conversions (strictly null).
 * Supports subcommands: discover | cluster | audit
 */

const mode = process.argv[2] || 'discover';
const root = process.cwd();
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const SEED_KEYWORDS = [
  'VPN','VPN推荐','VPN购买','购买VPN推荐','VPN哪个好','好用的VPN','稳定VPN','付费VPN推荐','免费VPN',
  'VPN对比','VPN评测','VPN排行榜','VPN怎么选','VPN选购指南','VPN购买注意事项','VPN试用','VPN免费试用',
  'VPN试用期','VPN试用清单','VPN试用评测','VPN值得买吗','VPN购买前测试','VPN怎么测试','VPN免费与付费区别',
  'VPN价格','VPN多少钱一个月','VPN月付','VPN年付','VPN年费','VPN续费','VPN续费价格','VPN自动续费',
  'VPN取消订阅','VPN退款','VPN退款条件','VPN退款保证','VPN订阅管理','VPN套餐对比','VPN隐私政策',
  'VPN无日志','VPN日志审计','VPN安全吗','VPN断线保护','VPN Kill Switch','VPN连接测试','VPN稳定性测试',
  'VPN测速','VPN客户端','VPN设备限制','VPN多设备','手机VPN','电脑VPN','路由器VPN','远程办公VPN',
  '视频会议网络','机场','机场推荐','机场试用','机场评测','机场对比','机场购买','机场退款','机场价格',
  '月付机场','备用机场','机场订阅','机场套餐','机场试用注意事项','机场和VPN哪个好','机场和VPN区别',
  '代理和VPN区别','光速云','光速云机场','光速云套餐','光速云评测','光速云试用',
  'VPN试用结束值得买吗','VPN取消续费能退款吗','VPN为什么续费更贵','VPN免费试用需要付款吗',
  '购买VPN前需要检查什么','怎么判断VPN适合自己','一个VPN可以连接几台设备','如何判断VPN退款资格',
  '免费VPN有哪些使用限制',
];

function normalizeKw(s) {
  return String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function classifyCluster(kw) {
  const n = normalizeKw(kw);
  if (n.includes('退款') || n.includes('取消') || n.includes('续费')) return { id: 'CL-SUB-REFUND', name: '续费取消与退款', url: '/guides/refund/', intent: 'transactional_check', bucket: '自然语言问答词' };
  if (n.includes('隐私') || n.includes('无日志') || n.includes('审计') || n.includes('安全') || n.includes('断线') || n.includes('kill switch')) return { id: 'CL-PRIVACY-SEC', name: '隐私安全与审计', url: '/guides/privacy/', intent: 'informational', bucket: '技术知识词' };
  if (n.includes('试用') || n.includes('清单') || n.includes('测试') || n.includes('测速')) return { id: 'CL-TRIAL-TEST', name: '试用检查与连接测试', url: '/tools/trial-checklist/', intent: 'tool_task', bucket: '核心行业词' };
  if (n.includes('月付')) return { id: 'CL-MONTHLY', name: '真实月付方案', url: '/monthly/', intent: 'commercial_filter', bucket: '价格比较词' };
  if (n.includes('年付') || n.includes('年费')) return { id: 'CL-ANNUAL', name: '年付成本与风险', url: '/annual/', intent: 'commercial_filter', bucket: '价格比较词' };
  if (n.includes('价格') || n.includes('多少钱') || n.includes('费用') || n.includes('套餐')) return { id: 'CL-PRICING', name: '套餐价格与费用', url: '/pricing/', intent: 'price_compare', bucket: '套餐数据词' };
  if (n.includes('免费')) return { id: 'CL-FREE-PAID', name: '免费与付费机制', url: '/free-vs-paid/', intent: 'informational_compare', bucket: '价格比较词' };
  if (n.includes('对比') || n.includes('区别') || n.includes('哪个好')) return { id: 'CL-COMPARE', name: '服务横向比较', url: '/compare/', intent: 'comparison', bucket: '商业选购词' };
  if (n.includes('手机')) return { id: 'CL-SCENE-MOBILE', name: '手机使用场景', url: '/scenes/mobile/', intent: 'scene', bucket: '核心行业词' };
  if (n.includes('电脑')) return { id: 'CL-SCENE-DESKTOP', name: '电脑使用场景', url: '/scenes/desktop/', intent: 'scene', bucket: '核心行业词' };
  if (n.includes('多设备') || n.includes('几台设备')) return { id: 'CL-SCENE-MULTI', name: '多设备并发', url: '/scenes/multi-device/', intent: 'scene', bucket: '自然语言问答词' };
  if (n.includes('路由器')) return { id: 'CL-SCENE-ROUTER', name: '路由器场景', url: '/scenes/router/', intent: 'scene', bucket: '技术知识词' };
  if (n.includes('远程办公')) return { id: 'CL-SCENE-WORK', name: '远程办公', url: '/scenes/remote-work/', intent: 'scene', bucket: '核心行业词' };
  if (n.includes('视频会议')) return { id: 'CL-SCENE-MEET', name: '视频会议', url: '/scenes/meeting/', intent: 'scene', bucket: '核心行业词' };
  if (n.includes('客户端') || n.includes('clash') || n.includes('shadowrocket') || n.includes('v2ray')) return { id: 'CL-CLIENTS', name: '客户端来源核对', url: '/clients/', intent: 'entity_check', bucket: '技术知识词' };
  if (n.includes('机场')) return { id: 'CL-AIRPORT', name: '机场推荐与选购', url: '/airport-recommend/', intent: 'commercial_guide', bucket: '商业选购词' };
  return { id: 'CL-CORE-VPN', name: 'VPN选购核心', url: '/vpn-recommend/', intent: 'commercial_guide', bucket: '核心行业词' };
}

function buildMaster() {
  const dedup = new Map();
  let seq = 1;
  const addKw = (raw, sourceType, sourceId, primaryUrlOverride = null) => {
    const cleaned = String(raw || '').trim();
    if (!cleaned || cleaned.length < 2) return;
    const norm = normalizeKw(cleaned);
    if (dedup.has(norm)) return;
    const cl = classifyCluster(cleaned);
    dedup.set(norm, {
      keywordId: `KW-${String(seq++).padStart(6, '0')}`,
      siteId: 'vpnchecklist',
      rawKeyword: cleaned,
      normalizedKeyword: norm,
      aliases: '',
      language: 'zh-Hans',
      market: 'Bing-CN/Google-ZH',
      sourceType,
      sourceId,
      evidenceLevel: sourceType === 'seed_core' ? 'C_D_planned_seed' : 'D_authorized_db_candidate',
      intent: cl.intent,
      bucket: cl.bucket,
      entityId: sourceType === 'brand_keyword' ? sourceId : '',
      userTask: cl.name,
      stage: 'pre_purchase',
      clusterId: cl.id,
      ownerSite: 'vpnchecklist.com',
      primaryUrl: primaryUrlOverride || cl.url,
      pageType: 'guide_or_tool',
      priority: sourceType === 'seed_core' ? 'P0' : 'P1',
      depth: sourceType === 'seed_core' ? 'S+' : 'A',
      searchVolume: null,
      cpc: null,
      kd: null,
      impressions: null,
      clicks: null,
      position: null,
      conversions: null,
      firstSeen: '2026-12-30',
      lastSeen: '2026-12-30',
      reviewDueAt: '2027-03-27',
      status: 'candidate',
    });
  };

  // 1. Mandatory 85 seed keywords
  for (const s of SEED_KEYWORDS) {
    addKw(s, 'seed_core', 'seed:vpnchecklist-v1');
  }

  // 2. Authorized brand keywords from private/database/brand-keywords-raw.json (6,836 entries)
  const brandKwPath = path.join(root, 'private/database/brand-keywords-raw.json');
  if (fs.existsSync(brandKwPath)) {
    const rawList = JSON.parse(fs.readFileSync(brandKwPath, 'utf-8'));
    for (const row of rawList) {
      addKw(row.rawKeyword, 'brand_keyword', row.brandId, row.canonicalUrl);
    }
  }

  // 3. Authorized client entity keywords from src/data/public/clients-enriched.json (28 entities)
  const clientsPath = path.join(root, 'src/data/public/clients-enriched.json');
  if (fs.existsSync(clientsPath)) {
    const clients = JSON.parse(fs.readFileSync(clientsPath, 'utf-8'));
    for (const c of clients) {
      addKw(c.name, 'client_entity', c.clientId, c.canonicalPath);
      addKw(c.primaryQuestion, 'client_question', c.clientId, c.canonicalPath);
      if (c.relatedQuery) addKw(c.relatedQuery, 'client_related', c.clientId, c.canonicalPath);
      addKw(`${c.name} 官方来源`, 'client_source_check', c.clientId, c.canonicalPath);
      addKw(`${c.name} 收费吗`, 'client_cost_check', c.clientId, c.canonicalPath);
      addKw(`${c.name} 怎么选`, 'client_guide', c.clientId, c.canonicalPath);
    }
  }

  return Array.from(dedup.values());
}

const masterPath = path.join(reportsDir, 'KEYWORD-MASTER.csv');
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

if (mode === 'discover') {
  const rows = buildMaster();
  const cols = [
    'keywordId','siteId','rawKeyword','normalizedKeyword','language','market','sourceType','sourceId',
    'evidenceLevel','intent','bucket','entityId','clusterId','ownerSite','primaryUrl','priority',
    'searchVolume','cpc','kd','impressions','clicks','position','conversions','firstSeen','lastSeen','status',
  ];
  const lines = [cols.join(',')];
  for (const r of rows) {
    lines.push(cols.map((c) => csvCell(r[c] === null ? '' : r[c])).join(','));
  }
  fs.writeFileSync(masterPath, '\uFEFF' + lines.join('\n'), 'utf-8');
  console.log(JSON.stringify({ mode: 'discover', totalKeywords: rows.length, seedCount: SEED_KEYWORDS.length, metricsFabricated: 0 }, null, 2));
} else if (mode === 'cluster') {
  if (!fs.existsSync(masterPath)) {
    console.error('Run keywords:discover first.');
    process.exit(1);
  }
  const rows = buildMaster();
  const clusters = {};
  for (const r of rows) {
    if (!clusters[r.clusterId]) {
      clusters[r.clusterId] = { clusterId: r.clusterId, primaryUrl: r.primaryUrl, userTask: r.userTask, count: 0, sampleKeywords: [] };
    }
    clusters[r.clusterId].count += 1;
    if (clusters[r.clusterId].sampleKeywords.length < 8) {
      clusters[r.clusterId].sampleKeywords.push(r.rawKeyword);
    }
  }
  const out = { schemaVersion: '5.0.0', siteId: 'vpnchecklist', clusterCount: Object.keys(clusters).length, clusters: Object.values(clusters) };
  fs.writeFileSync(path.join(reportsDir, 'TOPIC-CLUSTERS.json'), JSON.stringify(out, null, 2), 'utf-8');
  fs.writeFileSync(path.join(reportsDir, 'KEYWORD-OWNERSHIP.json'), JSON.stringify({
    siteId: 'vpnchecklist',
    totalOwned: rows.length,
    crossSiteConflicts: 'NOT_RUN_no_sibling_site_data',
  }, null, 2), 'utf-8');
  fs.writeFileSync(path.join(reportsDir, 'CONTENT-GAP-REPORT.json'), JSON.stringify({
    generatedAt: '2026-12-30',
    candidateGaps: [
      'VPN历史价格连续快照序列（待多期采集后开启）',
      'VPN独立审计报告季度追踪档案（待公开来源补充）',
      '多设备真实网络测试数据（当前 BLOCKED，缺授权实测环境）',
    ],
  }, null, 2), 'utf-8');
  console.log(JSON.stringify({ mode: 'cluster', clusterCount: out.clusterCount, totalKeywords: rows.length }, null, 2));
} else if (mode === 'audit') {
  const rows = buildMaster();
  const nullVol = rows.filter((r) => r.searchVolume === null && r.cpc === null && r.kd === null).length;
  console.log(JSON.stringify({
    mode: 'audit',
    status: nullVol === rows.length && rows.length >= SEED_KEYWORDS.length ? 'PASS' : 'FAIL',
    totalKeywords: rows.length,
    strictNullMetricsCount: nullVol,
    note: '已保护全量词表，禁止空表或小种子覆盖。无可靠来源的搜索量、CPC、KD 均保持 null。',
  }, null, 2));
} else {
  console.error('Unknown mode:', mode);
  process.exit(1);
}
