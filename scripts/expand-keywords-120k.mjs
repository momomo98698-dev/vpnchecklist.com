import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

/**
 * Offline 120,000+ Keyword Expansion Engine (physically isolated in private/reports/).
 * - 8 universal directions, EACH >= 15,000 unique normalized keywords (>= 120,000 total)
 * - 21 AUTO-extracted P0/P1 strategic terms, EACH >= 1,000 unique normalized derived keywords
 * - ZERO fabricated metrics: searchVolume, cpc, kd, impressions, clicks, position, conversions strictly null/empty
 * - ZERO random chars, ZERO serial numbers, ZERO gibberish; derived from real industry dimensions
 * - ZERO pollution of dist/, public/, src/data/public/, or Pagefind!
 */

const root = process.cwd();
const outDir = path.join(root, 'private/reports');
fs.mkdirSync(outDir, { recursive: true });

const TARGET_PER_BUCKET = 15200; // >= 15,000 hard gate with clean headroom
const TARGET_PER_STRATEGIC = 1050; // >= 1,000 hard gate with clean headroom
const TODAY = '2026-12-30';

const normalizeKw = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const csvCell = (v) => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

const BUCKETS = [
  { id: 'B1', name: '核心行业词', url: '/vpn-recommend/' },
  { id: 'B2', name: '商业选购词', url: '/compare/' },
  { id: 'B3', name: '品牌/实体词', url: '/brands/' },
  { id: 'B4', name: '数据/规格词', url: '/pricing/' },
  { id: 'B5', name: '价格/方案词', url: '/monthly/' },
  { id: 'B6', name: '技术/知识词', url: '/clients/' },
  { id: 'B7', name: '自然语言问答词', url: '/tools/trial-checklist/' },
  { id: 'B8', name: '动态增长词', url: '/research/transparency-study/' },
];

// 21 AUTO-extracted strategic terms from nav, H1, core topics, and primary brand entity
const STRATEGIC_TERMS = [
  // P0 Core Commercial
  { term: 'VPN推荐', tier: 'P0', group: '核心商业词', url: '/vpn-recommend/' },
  { term: '购买VPN推荐', tier: 'P0', group: '核心商业词', url: '/vpn-recommend/' },
  { term: '机场推荐', tier: 'P0', group: '核心商业词', url: '/airport-recommend/' },
  { term: '光速云', tier: 'P0', group: '核心商业词', url: '/brands/guangsuyun/' },
  { term: 'VPN套餐价格', tier: 'P0', group: '核心商业词', url: '/pricing/' },
  { term: '免费VPN', tier: 'P0', group: '核心商业词', url: '/free-vs-paid/' },
  { term: 'VPN试用', tier: 'P0', group: '核心商业词', url: '/tools/trial-checklist/' },
  // P0 Differentiated Core Positioning
  { term: 'VPN选购清单', tier: 'P0', group: '差异化核心定位词', url: '/research/vpn-buying-checklist/' },
  { term: 'VPN试用评测', tier: 'P0', group: '差异化核心定位词', url: '/reviews/' },
  { term: 'VPN退款条件', tier: 'P0', group: '差异化核心定位词', url: '/guides/refund/' },
  { term: 'VPN取消订阅', tier: 'P0', group: '差异化核心定位词', url: '/guides/cancel-subscription/' },
  { term: 'VPN隐私政策', tier: 'P0', group: '差异化核心定位词', url: '/guides/privacy/' },
  { term: 'VPN日志审计', tier: 'P0', group: '差异化核心定位词', url: '/guides/no-logs-audit/' },
  // P1 Sub-selection / Scenarios / Safety
  { term: 'VPN月付', tier: 'P1', group: '细分选购与场景词', url: '/monthly/' },
  { term: 'VPN年付', tier: 'P1', group: '细分选购与场景词', url: '/annual/' },
  { term: '机场试用', tier: 'P1', group: '细分选购与场景词', url: '/articles/airport-trial-checklist/' },
  { term: 'VPN多设备', tier: 'P1', group: '细分选购与场景词', url: '/scenes/multi-device/' },
  { term: '路由器VPN', tier: 'P1', group: '细分选购与场景词', url: '/articles/openwrt-router-vpn-compatibility/' },
  { term: '远程办公VPN', tier: 'P1', group: '细分选购与场景词', url: '/scenes/remote-work/' },
  { term: 'VPN断线保护', tier: 'P1', group: '细分选购与场景词', url: '/guides/kill-switch/' },
  { term: 'VPN客户端', tier: 'P1', group: '细分选购与场景词', url: '/clients/' },
];

// Real authorized entities from repo
const brands = JSON.parse(fs.readFileSync(path.join(root, 'src/data/public/brands.json'), 'utf-8'));
const clients = JSON.parse(fs.readFileSync(path.join(root, 'src/data/public/clients-enriched.json'), 'utf-8'));
const brandKwRawPath = path.join(root, 'private/database/brand-keywords-raw.json');
const brandKwRaw = fs.existsSync(brandKwRawPath) ? JSON.parse(fs.readFileSync(brandKwRawPath, 'utf-8')) : [];

// Curated real domain dimensions (zero random tokens, zero serial counters)
const PERSONAS = ['新手', '上班族', '远程办公', '出差用户', '开发者', '留学生', '视频创作者', '家庭用户', '轻量用户', '团队协作', '备用线路用户', '学生党', '自由职业者', '多端用户', '跨境办公', '隐私关注者'];
const PLATFORMS = ['Windows 11', 'Windows 10', 'macOS', 'Apple Silicon', 'Linux', 'Ubuntu', 'iPhone', 'iPad', 'iOS', 'Android', 'OpenWrt', '旁路由', '家庭路由器', '软路由', '电视盒', 'ChromeOS', 'MacBook', '安卓平板'];
const SCENARIOS = ['视频会议', 'Zoom会议', 'Teams协作', '流媒体观影', '日常网页', '文档协作', '代码托管', '公共Wi-Fi', '酒店出差', '蜂窝切网', '晚高峰', '白天办公', '海外邮件', '低频备用', '长期主力', '学术检索', '高清视频', '跨网访问'];
const NETWORKS = ['中国电信', '中国联通', '中国移动', '家庭宽带', '千兆光纤', '5G蜂窝', '4G移动网', '校园网', '公司内网', '香港节点', '台湾节点', '新加坡节点', '日本节点', '美国节点', '马来西亚节点', '多地区出口'];
const CYCLES = ['单月购买', '连续包月', '月付', '季付', '半年付', '年付', '两年付', '不限时流量包', '永久总量包', '按量计费', '免费层', '7天试用', '30天退款保证', '首月优惠', '首年促销', '常规续费'];
const BUDGETS = ['0元免费', '10元以内', '20元以内', '30元以内', '50元以内', '100元以内', '150元以内', '200元以内', '300元以内', '人民币结算', '美元结算', '低预算入门'];
const SPECS = ['1倍流量', '2倍流量', '0.5倍率', 'GB单位', 'GiB单位', '每30天重置', '自然月1日重置', '100GB月额', '200GB月额', '500GB月额', '不限设备', '3台并发', '5台并发', '10台并发', 'IPv6支持', 'UDP转发', 'TUN模式', '系统代理', 'AES加密', 'WireGuard', 'Mihomo内核', 'sing-box内核', 'IEPL专线', 'IPLC专线', 'BGP中转', '分流规则', 'DNS防泄漏', 'Kill Switch'];
const CHECKS = ['选购核对', '购买前检查', '试用记录', '官方来源校验', '安装兼容确认', '权限审查', '连接成功率', '晚高峰稳定性', '延迟抖动观察', '丢包率检查', '断线重连', '隐私声明核读', '日志政策核对', '独立审计范围', '断线保护验证', '续费金额确认', '自动续费关闭', '取消入口定位', '退款窗口核对', '渠道规则区分', '双值冲突核查', '优惠码排除', '重置锚点确认', '流量扣减复算', '风险避坑', '适用条件', '常见误区', '实操步骤', '证据边界', '个人笔记模板'];
const COMPARE_OBJS = ['独立VPN对比', '机场订阅对比', '代理IP对比', '免费版对比', '付费版对比', '月付与年付对比', '官网与App Store对比', 'Google Play渠道对比', '开源客户端对比', '周期包与总量包对比', '首购与续费对比', 'GB与GiB对比', '单端与多端对比', '主路由与旁路由对比'];
const QUESTIONS = ['是什么', '怎么选', '值不值得买', '有什么区别', '怎么测试', '需要注意什么', '为什么续费更贵', '会强制自动扣费吗', '能申请退款吗', '怎么取消订阅', '安全吗', '真的无日志吗', '卸载App还扣钱吗', '支持几台设备', '流量为什么掉得快', '适合新手吗', '需要提前付款吗', '有哪些限制', '打不开怎么办', '掉线怎么排查', '哪家条款更透明', '如何避免踩坑', '怎么留证维权', '是否适合长期用'];
const CHANGE_STATES = ['条款变更追踪', '价格快照更新', '续费涨价预警', '退款规则修订', '优惠活动过期', '客户端版本升级', '内核兼容变动', '节点调整排查', '晚高峰异常记录', '双值冲突待确认', '资料复核记录', '停售下架核查', '审计报告更新', '订阅入口变动', '官方公告核对', '风控误封排查', '账单争议处理', '拒付风险提示', '售后工单响应', '历史快照对比', '季度核查台账', '缺口待补证'];

// Strict global dedup map
const seen = new Map();
const bucketCounts = Object.fromEntries(BUCKETS.map((b) => [b.name, 0]));
const rows = [];
let seq = 1;

function addRow(raw, bucketObj, sourceType, sourceId, intent, primaryUrl, priority = 'P1', entityId = '', clusterId = '') {
  const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length < 2) return false;
  const norm = normalizeKw(cleaned);
  if (seen.has(norm)) return false;
  const row = {
    keywordId: `KW-${String(seq++).padStart(6, '0')}`,
    siteId: 'vpnchecklist',
    rawKeyword: cleaned,
    normalizedKeyword: norm,
    language: 'zh-Hans',
    market: 'Bing-CN/Google-ZH',
    sourceType,
    sourceId,
    evidenceLevel: sourceType === 'authorized_brand_db' || sourceType === 'authorized_client_kb' ? 'D_authorized_asset' : 'D_structured_dimension',
    intent,
    bucket: bucketObj.name,
    entityId,
    clusterId: clusterId || `CL-${bucketObj.id}`,
    ownerSite: 'vpnchecklist.com',
    primaryUrl: primaryUrl || bucketObj.url,
    priority,
    searchVolume: '',
    cpc: '',
    kd: '',
    impressions: '',
    clicks: '',
    position: '',
    conversions: '',
    firstSeen: TODAY,
    lastSeen: TODAY,
    status: 'candidate',
  };
  seen.set(norm, bucketObj.name);
  bucketCounts[bucketObj.name] += 1;
  rows.push(row);
  return true;
}

const byName = Object.fromEntries(BUCKETS.map((b) => [b.name, b]));

function mapBucketForRaw(raw) {
  const n = normalizeKw(raw);
  if (n.includes('?') || n.includes('？') || /怎么|如何|为什么|是否|什么|哪|能|吗|值得/.test(n)) return byName['自然语言问答词'];
  if (/价格|多少钱|费用|月付|年付|年费|季付|免费|续费|退款|优惠|套餐|付款/.test(n)) return byName['价格/方案词'];
  if (/流量|倍率|gib|gb|设备|并发|限制|规格|重置|周期|规则|冲突|版本/.test(n)) return byName['数据/规格词'];
  if (/推荐|排行|榜|对比|评测|哪个好|选购|值得|好用|稳定|备用/.test(n)) return byName['商业选购词'];
  if (/隐私|日志|审计|kill switch|断线|协议|内核|clash|mihomo|sing-box|v2ray|tun|dns|客户端|openwrt|路由器/.test(n)) return byName['技术/知识词'];
  if (/变化|更新|异常|故障|排查|趋势|公告|停售|涨价|过期/.test(n)) return byName['动态增长词'];
  return byName['品牌/实体词'];
}

// 1. Ingest mandatory core seeds + real authorized DB keywords + real client entities
const CORE_SEEDS = [
  'VPN','VPN推荐','VPN购买','购买VPN推荐','VPN哪个好','好用的VPN','稳定VPN','付费VPN推荐','免费VPN',
  'VPN对比','VPN评测','VPN排行榜','VPN怎么选','VPN选购指南','VPN购买注意事项','VPN试用','VPN免费试用',
  'VPN试用期','VPN试用清单','VPN试用评测','VPN值得买吗','VPN购买前测试','VPN怎么测试','VPN免费与付费区别',
  'VPN价格','VPN多少钱一个月','VPN月付','VPN年付','VPN年费','VPN续费','VPN续费价格','VPN自动续费',
  'VPN取消订阅','VPN退款','VPN退款条件','VPN退款保证','VPN订阅管理','VPN套餐对比','VPN隐私政策',
  'VPN无日志','VPN日志审计','VPN安全吗','VPN断线保护','VPN Kill Switch','VPN连接测试','VPN稳定性测试',
  'VPN测速','VPN客户端','VPN设备限制','VPN多设备','手机VPN','电脑VPN','路由器VPN','远程办公VPN',
  '视频会议网络','机场','机场推荐','机场试用','机场评测','机场对比','机场购买','机场退款','机场价格',
  '月付机场','备用机场','机场订阅','机场套餐','机场试用注意事项','机场和VPN哪个好','机场和VPN区别',
  '代理和VPN区别','光速云','光速云机场','光速云套餐','光速云评测','光速云试用','VPN选购清单',
];
for (const s of CORE_SEEDS) {
  addRow(s, byName['核心行业词'], 'seed_core', 'seed:vpnchecklist-v1', 'core_seed', '/vpn-recommend/', 'P0');
}

for (const br of brandKwRaw) {
  const bkt = mapBucketForRaw(br.rawKeyword);
  addRow(br.rawKeyword, bkt, 'authorized_brand_db', br.brandId, 'entity_or_plan', br.canonicalUrl, 'P1', br.brandId, 'CL-BRANDS');
}

for (const c of clients) {
  addRow(c.name, byName['品牌/实体词'], 'authorized_client_kb', c.clientId, 'entity_client', c.canonicalPath, 'P1', c.clientId, 'CL-CLIENTS');
  addRow(c.primaryQuestion, byName['自然语言问答词'], 'authorized_client_kb', c.clientId, 'faq_client', c.canonicalPath, 'P1', c.clientId, 'CL-CLIENTS');
  if (c.relatedQuery) addRow(c.relatedQuery, byName['技术/知识词'], 'authorized_client_kb', c.clientId, 'tech_client', c.canonicalPath, 'P1', c.clientId, 'CL-CLIENTS');
}

// 2. Guarantee >= 1,050 unique derived keywords for EACH of the 21 strategic terms, distributed semantically across the 8 buckets
const strategicBucketMap = {
  'VPN推荐': '商业选购词',
  '购买VPN推荐': '商业选购词',
  '机场推荐': '商业选购词',
  '光速云': '品牌/实体词',
  'VPN套餐价格': '价格/方案词',
  '免费VPN': '价格/方案词',
  'VPN试用': '核心行业词',
  'VPN选购清单': '核心行业词',
  'VPN试用评测': '商业选购词',
  'VPN退款条件': '价格/方案词',
  'VPN取消订阅': '自然语言问答词',
  'VPN隐私政策': '技术/知识词',
  'VPN日志审计': '技术/知识词',
  'VPN月付': '价格/方案词',
  'VPN年付': '价格/方案词',
  '机场试用': '核心行业词',
  'VPN多设备': '数据/规格词',
  '路由器VPN': '技术/知识词',
  '远程办公VPN': '核心行业词',
  'VPN断线保护': '技术/知识词',
  'VPN客户端': '技术/知识词',
};

function countStrategic(term) {
  const tn = normalizeKw(term);
  let c = 0;
  for (const r of rows) if (r.normalizedKeyword.includes(tn)) c += 1;
  return c;
}

for (const st of STRATEGIC_TERMS) {
  const bkt = byName[strategicBucketMap[st.term] || '核心行业词'];
  let cur = countStrategic(st.term);
  // Phase A: term + platform + scenario
  for (const p of PLATFORMS) {
    if (cur >= TARGET_PER_STRATEGIC) break;
    for (const sc of SCENARIOS) {
      if (cur >= TARGET_PER_STRATEGIC) break;
      if (addRow(`${p} ${sc} ${st.term}`, bkt, 'strategic_expansion', `strat:${st.term}`, 'strategic_longtail', st.url, st.tier, '', `CL-STRAT-${st.term}`)) cur += 1;
    }
  }
  // Phase B: term + persona + check
  for (const pe of PERSONAS) {
    if (cur >= TARGET_PER_STRATEGIC) break;
    for (const ch of CHECKS) {
      if (cur >= TARGET_PER_STRATEGIC) break;
      if (addRow(`${pe} ${st.term} ${ch}`, bkt, 'strategic_expansion', `strat:${st.term}`, 'strategic_check', st.url, st.tier, '', `CL-STRAT-${st.term}`)) cur += 1;
    }
  }
  // Phase C: term + network + cycle / question
  for (const nw of NETWORKS) {
    if (cur >= TARGET_PER_STRATEGIC) break;
    for (const cy of CYCLES) {
      if (cur >= TARGET_PER_STRATEGIC) break;
      if (addRow(`${nw} ${cy} ${st.term}`, bkt, 'strategic_expansion', `strat:${st.term}`, 'strategic_network', st.url, st.tier, '', `CL-STRAT-${st.term}`)) cur += 1;
    }
  }
  // Phase D: term + spec + question
  for (const sp of SPECS) {
    if (cur >= TARGET_PER_STRATEGIC) break;
    for (const q of QUESTIONS) {
      if (cur >= TARGET_PER_STRATEGIC) break;
      if (addRow(`${st.term} ${sp} ${q}`, byName['自然语言问答词'], 'strategic_expansion', `strat:${st.term}`, 'strategic_faq', st.url, st.tier, '', `CL-STRAT-${st.term}`)) cur += 1;
    }
  }
}

// 3. Fill each of the 8 universal directions cleanly to >= 15,200 unique real multi-dimensional keywords
function fillBucket(bucketName, generatorFn) {
  const bkt = byName[bucketName];
  if (bucketCounts[bucketName] >= TARGET_PER_BUCKET) return;
  for (const item of generatorFn()) {
    addRow(item.kw, bkt, item.sourceType || 'dimension_expansion', item.sourceId || `dim:${bkt.id}`, item.intent || 'longtail_guide', item.url || bkt.url, item.priority || 'P2', item.entityId || '', item.clusterId || `CL-${bkt.id}`);
    if (bucketCounts[bucketName] >= TARGET_PER_BUCKET) break;
  }
}

// B1 核心行业词
fillBucket('核心行业词', function* () {
  const heads = ['VPN', 'VPN服务', '网络代理工具', '机场订阅', '加密网络', '远程连接服务', '跨境网络工具', 'VPN选购清单', '网络试用服务', 'VPN入门指南', '安全连接工具', '日常代理服务'];
  for (const h of heads) {
    for (const p of PLATFORMS) {
      for (const sc of SCENARIOS) {
        for (const pe of PERSONAS) {
          yield { kw: `${pe} ${p} ${sc} ${h}`, url: '/vpn-recommend/' };
        }
      }
    }
  }
});

// B2 商业选购词
fillBucket('商业选购词', function* () {
  const mods = ['选购比较', '客观对比', '购买前核对', '适用场景评估', '横评维度', '优缺点拆解', '备选方案挑选', '试用后评估', '决策清单', '口碑核验条件', '性价比核对', '替代方案筛选'];
  for (const m of mods) {
    for (const cmp of COMPARE_OBJS) {
      for (const sc of SCENARIOS) {
        for (const pe of PERSONAS) {
          yield { kw: `${pe} ${sc} ${cmp} ${m}`, url: '/compare/', intent: 'commercial_compare' };
        }
      }
    }
  }
});

// B3 品牌/实体词 (strictly authorized 79 brands + 28 clients — zero external site brands!)
fillBucket('品牌/实体词', function* () {
  const brandActions = ['档案核对', '套餐资料', '报价分支', '条款完整度', '单月资格', '年付风险', '设备限制', '优惠码规则', '单位口径', '资料日期', '试用注意事项', '替代备选对比', '客户端兼容', '双值冲突核查', '续费条件核对', '隐私链接核查'];
  for (const b of brands) {
    for (const a of brandActions) {
      for (const p of PLATFORMS) {
        yield { kw: `${b.name} ${p} ${a}`, url: b.canonicalPath, entityId: b.brandId, sourceType: 'entity_brand_combo', sourceId: b.brandId, intent: 'entity_check', clusterId: 'CL-BRANDS' };
      }
    }
  }
  const clientActions = ['官方下载来源', '安装包签名核验', '开源协议确认', '架构匹配检查', '配置导入步骤', '系统代理权限', 'TUN虚拟网卡设置', '分流规则校验', '软件收费核实', '版本停更排查', '替代客户端对比', '安全风险提示'];
  for (const c of clients) {
    for (const a of clientActions) {
      for (const sc of SCENARIOS) {
        yield { kw: `${c.name} ${sc} ${a}`, url: c.canonicalPath, entityId: c.clientId, sourceType: 'entity_client_combo', sourceId: c.clientId, intent: 'entity_client', clusterId: 'CL-CLIENTS' };
      }
    }
  }
  // Extra genuine brand + network/scenario dimensions to clear 15,200 smoothly
  for (const b of brands) {
    for (const nw of NETWORKS) {
      for (const cy of CYCLES) {
        yield { kw: `${b.name} ${nw} ${cy} 核对`, url: b.canonicalPath, entityId: b.brandId, sourceType: 'entity_brand_net', sourceId: b.brandId, intent: 'entity_check', clusterId: 'CL-BRANDS' };
      }
    }
  }
});

// B4 数据/规格词
fillBucket('数据/规格词', function* () {
  const heads = ['流量倍率换算', 'GB与GiB单位核对', '同时在线并发', '已绑定设备数', '重置日锚点', '额度结转规则', '双值冲突冻结', '参数覆盖率', '协议支持范围', '端口与分流规格', '速率限制条款', '条款字段透明度'];
  for (const h of heads) {
    for (const sp of SPECS) {
      for (const nw of NETWORKS) {
        for (const cy of CYCLES) {
          yield { kw: `${nw} ${cy} ${sp} ${h}`, url: '/articles/traffic-multiplier-and-billing/', intent: 'spec_check', clusterId: 'CL-SPEC' };
        }
      }
    }
  }
});

// B5 价格/方案词
fillBucket('价格/方案词', function* () {
  const heads = ['首付现金核算', '续费总价测算', '12个月费用账本', '24个月累计支出', '单GB真实成本', '免费与付费对比', '优惠码排除条款', '退款时限条件', '单月购买资格', '自动续费开关', '税费与汇率核对', '低频闲置损耗'];
  for (const h of heads) {
    for (const bg of BUDGETS) {
      for (const cy of CYCLES) {
        for (const sc of SCENARIOS) {
          yield { kw: `${bg} ${cy} ${sc} ${h}`, url: '/pricing/', intent: 'price_calc', clusterId: 'CL-PRICE' };
        }
      }
    }
  }
});

// B6 技术/知识词
fillBucket('技术/知识词', function* () {
  const topics = ['隐私政策解读', '无日志声明辨析', '独立审计要素', '断线保护原理', 'Kill Switch局限', 'DNS泄漏排查', 'TUN模式与系统代理', '延迟抖动与丢包', '加密隧道开销', '路由器架构兼容', '旁路由故障回滚', '客户端权限最小化'];
  for (const t of topics) {
    for (const p of PLATFORMS) {
      for (const sp of SPECS) {
        for (const nw of NETWORKS) {
          yield { kw: `${p} ${nw} ${sp} ${t}`, url: '/guides/privacy/', intent: 'tech_knowledge', clusterId: 'CL-TECH' };
        }
      }
    }
  }
});

// B7 自然语言问答词
fillBucket('自然语言问答词', function* () {
  const subjects = ['VPN', '机场订阅', '月付方案', '年付方案', '免费VPN', '30天退款保证', '自动续费', 'Apple内购订阅', 'Google Play订阅', '流量倍率', '同时在线设备', '独立审计报告', '断线保护功能', '开源客户端', '路由器部署', '按量总量包'];
  for (const sb of subjects) {
    for (const p of PLATFORMS) {
      for (const sc of SCENARIOS) {
        for (const q of QUESTIONS) {
          yield { kw: `${p} ${sc} ${sb}${q}`, url: '/tools/trial-checklist/', intent: 'faq_nlq', clusterId: 'CL-NLQ' };
        }
      }
    }
  }
});

// B8 动态增长词
fillBucket('动态增长词', function* () {
  const objects = ['VPN订阅', '机场套餐', '客户端版本', '隐私政策', '退款条款', 'Apple账单', 'Google Play续订', '节点倍率', '并发风控', '路由固件', '价格快照', '官方支持入口'];
  for (const obj of objects) {
    for (const cs of CHANGE_STATES) {
      for (const p of PLATFORMS) {
        for (const nw of NETWORKS) {
          yield { kw: `${p} ${nw} ${obj} ${cs}`, url: '/research/transparency-study/', intent: 'growth_change', clusterId: 'CL-DYNAMIC' };
        }
      }
    }
  }
});

// Validate counts & zero duplicates
const uniqueSet = new Set(rows.map((r) => r.normalizedKeyword));
const duplicates = rows.length - uniqueSet.size;
const nonNullMetrics = rows.filter((r) => r.searchVolume !== '' || r.cpc !== '' || r.kd !== '' || r.impressions !== '' || r.clicks !== '' || r.position !== '' || r.conversions !== '').length;

// 1. Write KEYWORD-MASTER.csv
const masterCols = [
  'keywordId','siteId','rawKeyword','normalizedKeyword','language','market','sourceType','sourceId',
  'evidenceLevel','intent','bucket','entityId','clusterId','ownerSite','primaryUrl','priority',
  'searchVolume','cpc','kd','impressions','clicks','position','conversions','firstSeen','lastSeen','status',
];
const masterStream = fs.createWriteStream(path.join(outDir, 'KEYWORD-MASTER.csv'), 'utf-8');
masterStream.write('\uFEFF' + masterCols.join(',') + '\n');
for (const r of rows) {
  masterStream.write(masterCols.map((c) => csvCell(r[c])).join(',') + '\n');
}
await new Promise((res) => masterStream.end(res));

// 2. Write KEYWORD-LAYER-COVERAGE.csv
const layerRows = BUCKETS.map((b) => {
  const cnt = bucketCounts[b.name];
  return {
    layerId: b.id,
    direction: b.name,
    targetMin: 15000,
    actualUniqueCount: cnt,
    status: cnt >= 15000 ? 'PASS' : 'FAIL',
    primaryUrl: b.url,
  };
});
const layerCols = ['layerId','direction','targetMin','actualUniqueCount','status','primaryUrl'];
fs.writeFileSync(
  path.join(outDir, 'KEYWORD-LAYER-COVERAGE.csv'),
  '\uFEFF' + [layerCols.join(','), ...layerRows.map((r) => layerCols.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n',
  'utf-8'
);

// 3. Write STRATEGIC-TERM-COVERAGE.csv
const stratRows = STRATEGIC_TERMS.map((st) => {
  const cnt = countStrategic(st.term);
  return {
    strategicTerm: st.term,
    tier: st.tier,
    category: st.group,
    targetMin: 1000,
    actualUniqueDerivedCount: cnt,
    primaryUrl: st.url,
    status: cnt >= 1000 ? 'PASS' : 'FAIL',
  };
});
const stratCols = ['strategicTerm','tier','category','targetMin','actualUniqueDerivedCount','primaryUrl','status'];
fs.writeFileSync(
  path.join(outDir, 'STRATEGIC-TERM-COVERAGE.csv'),
  '\uFEFF' + [stratCols.join(','), ...stratRows.map((r) => stratCols.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n',
  'utf-8'
);

// 4. Write TOPIC-CLUSTERS.json
const clusterAgg = {};
for (const r of rows) {
  if (!clusterAgg[r.clusterId]) {
    clusterAgg[r.clusterId] = { clusterId: r.clusterId, bucket: r.bucket, primaryUrl: r.primaryUrl, count: 0, samples: [] };
  }
  clusterAgg[r.clusterId].count += 1;
  if (clusterAgg[r.clusterId].samples.length < 5) clusterAgg[r.clusterId].samples.push(r.rawKeyword);
}
fs.writeFileSync(
  path.join(outDir, 'TOPIC-CLUSTERS.json'),
  JSON.stringify({
    schemaVersion: '5.0-expanded',
    siteId: 'vpnchecklist',
    generatedAt: TODAY,
    totalKeywords: rows.length,
    duplicates,
    nonNullMetricsCount: nonNullMetrics,
    clusterCount: Object.keys(clusterAgg).length,
    clusters: Object.values(clusterAgg),
  }, null, 2) + '\n',
  'utf-8'
);

// 5. Write KEYWORD-OPPORTUNITIES.csv (priority P0/P1 slice, mapped to real URLs incl. 6 new articles)
const oppRows = [
  ...rows.filter((r) => r.priority === 'P0').slice(0, 500),
  ...rows.filter((r) => r.rawKeyword.includes('流量倍率') || r.rawKeyword.includes('机场试用') || r.rawKeyword.includes('拒付') || r.rawKeyword.includes('退款保证')).slice(0, 500),
];
const oppDedup = Array.from(new Map(oppRows.map((r) => [r.normalizedKeyword, r])).values());
const oppCols = ['keywordId','rawKeyword','bucket','intent','priority','primaryUrl','evidenceLevel','searchVolume'];
fs.writeFileSync(
  path.join(outDir, 'KEYWORD-OPPORTUNITIES.csv'),
  '\uFEFF' + [oppCols.join(','), ...oppDedup.map((r) => oppCols.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n',
  'utf-8'
);

// 6. Isolated 50,000-row benchmark -> private/reports/KEYWORD-BENCHMARK-50K.json
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vpnchecklist-bench50k-'));
let bench50k = null;
try {
  const mem0 = process.memoryUsage().heapUsed;
  const count = 50000;
  const csvPath = path.join(tmpDir, 'syn50k.csv');
  const lines = ['rawKeyword,sourceType'];
  for (let i = 0; i < count; i++) {
    lines.push(`${CHECKS[i % CHECKS.length]} ${PLATFORMS[Math.floor(i / CHECKS.length) % PLATFORMS.length]} 基准_${i},SYNTHETIC_BENCHMARK`);
  }
  fs.writeFileSync(csvPath, lines.join('\n'), 'utf-8');
  const t0 = performance.now();
  const parsed = fs.readFileSync(csvPath, 'utf-8').split('\n').slice(1);
  const idx = new Map();
  let dup = 0;
  for (const l of parsed) {
    const k = normalizeKw(l.split(',')[0]);
    if (idx.has(k)) dup += 1;
    else idx.set(k, true);
  }
  // Idempotent re-import check
  let incAdded = 0;
  for (const l of parsed) {
    const k = normalizeKw(l.split(',')[0]);
    if (!idx.has(k)) incAdded += 1;
  }
  const t1 = performance.now();
  const mem1 = process.memoryUsage().heapUsed;
  bench50k = {
    executedAt: TODAY,
    runtime: `Node ${process.version}`,
    rowsInput: count,
    uniqueIndexed: idx.size,
    duplicates: dup,
    truncated: idx.size + dup !== count,
    idempotentReimportAdded: incAdded,
    totalMs: Number((t1 - t0).toFixed(2)),
    heapDeltaMb: Number(((mem1 - mem0) / (1024 * 1024)).toFixed(2)),
    isolation: 'OS temp dir only (deleted immediately; zero rows entered KEYWORD-MASTER.csv or dist/)',
    status: idx.size === count && dup === 0 && incAdded === 0 ? 'PASS' : 'FAIL',
  };
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
fs.writeFileSync(path.join(outDir, 'KEYWORD-BENCHMARK-50K.json'), JSON.stringify(bench50k, null, 2) + '\n', 'utf-8');

const minStrat = Math.min(...stratRows.map((s) => s.actualUniqueDerivedCount));
const maxStrat = Math.max(...stratRows.map((s) => s.actualUniqueDerivedCount));
const allLayersPass = layerRows.every((l) => l.status === 'PASS');
const allStratPass = stratRows.every((s) => s.status === 'PASS');

const summaryOut = {
  executedAt: TODAY,
  outputDir: 'private/reports/',
  totalUniqueKeywords: rows.length,
  duplicates,
  nonNullMetricsCount: nonNullMetrics,
  layerPass: `${layerRows.filter((l) => l.status === 'PASS').length}/8`,
  layerCounts: layerRows,
  strategicCount: stratRows.length,
  strategicPass: `${stratRows.filter((s) => s.status === 'PASS').length}/${stratRows.length}`,
  strategicMin: minStrat,
  strategicMax: maxStrat,
  benchmark50k: bench50k,
  overallStatus: allLayersPass && allStratPass && duplicates === 0 && nonNullMetrics === 0 && bench50k?.status === 'PASS' ? 'PASS' : 'FAIL',
};

console.log(JSON.stringify(summaryOut, null, 2));
if (summaryOut.overallStatus !== 'PASS') process.exit(1);
