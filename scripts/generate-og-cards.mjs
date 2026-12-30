import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/**
 * Generates crisp 1200x630 custom Open Graph JPEG cards locally using sharp + SVG.
 * Deep-ocean-blue tech lab aesthetic matching Plan C (vpnchecklist.com).
 */
const outDir = path.resolve(process.cwd(), 'public/og');
fs.mkdirSync(outDir, { recursive: true });

const CARDS = [
  { file: 'pillar-buying-checklist.jpg', kicker: 'S++ 万字核心研究支柱', title: 'VPN选购与试用完整清单', sub: '17 个章节 · 15,189 去重有效汉字 · 覆盖兼容、隐私与续费退款' },
  { file: 'research-transparency.jpg', kicker: '原创研究一 · 可复算数据集', title: '消费条件透明度研究', sub: '79 家授权样本 × 9 项字段 = 711 格 · 309 可核查 / 7 冲突 / 395 未知' },
  { file: 'research-trial-refund.jpg', kicker: '原创研究二 · 官方口径复核', title: '免费试用与退款保证分类研究', sub: '拆解永久免费、限时试用、30天退款保证与首期优惠四种合同机制' },
  { file: 'research-multi-device.jpg', kicker: '原创研究三 · BLOCKED 方法声明', title: '多设备及实际试用体验研究', sub: '公开四终端实验协议、成功率公式与复算规范（缺实测环境不造假曲线）' },
  { file: 'brand-guangsuyun.jpg', kicker: '授权品牌事实档案 · JC-001', title: '光速云套餐与条款核对', sub: '7 条原始套餐行 · 轻量B版与永久C包拆解 · 本站未执行独立测速' },
  { file: 'tool-checklist.jpg', kicker: '纯本地交互工具 · 零购买门槛', title: 'VPN试用检查清单', sub: '6 大阶段 · 39 项核对规则 · 必要项失败不可抵消' },
  { file: 'tool-notes.jpg', kicker: 'IndexedDB 本地隐私工具', title: '个人试用笔记管理工具', sub: '状态筛选 · 防 XSS 纯文本展示 · CSV 防注入 · .ics 退订提醒导出' },
  { file: 'tool-cost.jpg', kicker: '纯现金流模型 · A/B 并排对比', title: '费用试算与流量倍率计算', sub: '12/24个月支出 · 未知续费不误估 · 保本使用月数 · GiB/GB 换算' },
  { file: 'tool-refund.jpg', kicker: '渠道分流核对工具', title: '退款条件核对工具', sub: '区分官网、Apple 与 Google Play · 取消自动续费 ≠ 退款成功' },
  { file: 'tool-compare.jpg', kicker: '客观横向比较 · 推广隔离', title: '独立VPN、机场与代理对比', sub: '支持只看差异、清空对比与未知项显式标注' },
  { file: 'topic-vpn-recommend.jpg', kicker: 'A01 · S+ P0 选购专题', title: '购买VPN推荐与核对框架', sub: '先明确设备与隐私边界，拒绝无依据综合排行榜' },
  { file: 'topic-airport-recommend.jpg', kicker: 'A02 · S+ P0 选购专题', title: '机场推荐与风险排雷指南', sub: '拆解 79 家档案、14 行双值冲突、币种与 GiB 单位陷阱' },
  { file: 'topic-pricing.jpg', kicker: 'A04 · 价格总表', title: '套餐价格与周期分离总表', sub: 'CNY 真实月付 / 年付 / 一次性 / USD 独立组（716 分支）' },
  { file: 'topic-monthly.jpg', kicker: 'A05 · S P1 专题', title: '月付方案（真实单月可购）', sub: '剔除年付折算伪月付 · 核对 30 天滚动与自然月锚点' },
  { file: 'topic-annual.jpg', kicker: 'A06 · S P1 专题', title: '年付方案与预付风险账本', sub: '保本门槛 · 沉没成本 · 优惠码排除与续费涨价预警' },
  { file: 'topic-free-vs-paid.jpg', kicker: 'A07 · S+ P0 专题', title: '免费与付费VPN方案辨析', sub: '透明免费层 vs 广告变现风险 · 预付退款与试用边界' },
  { file: 'topic-methodology.jpg', kicker: 'A08 · S P0 方法专题', title: '评测方法与四级证据标准', sub: 'A/B/C/D 证据隔离 · 0/0=未知 · PROMO_ENABLED=false 一致性回归' },
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

for (const c of CARDS) {
  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#031B3D"/>
        <stop offset="55%" stop-color="#00142F"/>
        <stop offset="100%" stop-color="#042E57"/>
      </linearGradient>
      <radialGradient id="glow" cx="85%" cy="22%" r="45%">
        <stop offset="0%" stop-color="#13F2F4" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#13F2F4" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <rect width="1200" height="630" fill="url(#glow)"/>
    <rect x="44" y="44" width="1112" height="542" rx="28" fill="none" stroke="#13F2F4" stroke-opacity="0.32" stroke-width="2"/>
    <circle cx="110" cy="116" r="28" fill="#052652" stroke="#13F2F4" stroke-width="3"/>
    <line x1="110" y1="116" x2="110" y2="98" stroke="#13F2F4" stroke-width="3" stroke-linecap="round"/>
    <line x1="110" y1="116" x2="124" y2="122" stroke="#13F2F4" stroke-width="3" stroke-linecap="round"/>
    <text x="156" y="114" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="28" font-weight="800" fill="#FFFFFF">VPN选购清单</text>
    <text x="156" y="140" font-family="SF Mono, Menlo, monospace" font-size="18" fill="#13F2F4">vpnchecklist.com</text>
    <rect x="82" y="205" width="${Math.min(540, Math.max(220, c.kicker.length * 22 + 56))}" height="46" rx="23" fill="#086B9A" fill-opacity="0.45" stroke="#13F2F4" stroke-opacity="0.65" stroke-width="1.5"/>
    <text x="108" y="236" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="22" font-weight="700" fill="#13F2F4">${esc(c.kicker)}</text>
    <text x="82" y="346" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="60" font-weight="900" fill="#FFFFFF">${esc(c.title)}</text>
    <text x="82" y="422" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="27" font-weight="500" fill="#C2D7EE">${esc(c.sub)}</text>
    <line x1="82" y1="496" x2="1118" y2="496" stroke="#086B9A" stroke-opacity="0.55" stroke-width="1.5"/>
    <text x="82" y="542" font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif" font-size="22" fill="#8CCAE8">先试用，再判断，选对适合自己的VPN · 零购买门槛 · 纯本地决策工具</text>
  </svg>`;

  await sharp(Buffer.from(svg))
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(outDir, c.file));
}

console.log(`[generate-og-cards] Generated ${CARDS.length} custom 1200x630 OG JPEG cards in public/og/.`);
