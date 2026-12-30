export const SITE_CONFIG = {
  siteId: 'vpnchecklist',
  zhBrand: 'VPN选购清单',
  enBrand: 'VPN Checklist',
  domain: 'vpnchecklist.com',
  siteUrl: 'https://vpnchecklist.com',
  slogan: '先试用，再判断，选对适合自己的VPN。',
  heroH1Line1: '试用结束，',
  heroH1Line2: '值得留下吗？',
  heroTitle: 'VPN选购清单 - VPN推荐、机场推荐、试用评测与套餐对比',
  heroDescription:
    'VPN选购清单提供VPN与机场选购指南、试用检查工具、套餐价格比较、隐私政策解读、客户端使用教程及续费退款条件核对。',
  primaryBrandId: 'JC-001',
  primaryBrandName: '光速云',
  primaryBrandPath: '/brands/guangsuyun/',
  contactTg: '@XXFF555333',
  contactTgUrl: 'https://t.me/XXFF555333',
  dataConfirmedOn: '2026-12-27',
  buildDate: '2026-12-30',
  reviewDueAt: '2027-03-27',
} as const;

export const isIndexable = (): boolean => process.env.INDEXABLE !== 'false';
export const isPromoEnabled = (): boolean => process.env.PROMO_ENABLED !== 'false';

/** Format any ISO date or string to YYYY-MM-DD for UI display */
export function formatDisplayDate(input: string | Date | null | undefined): string {
  if (!input) return '待核验';
  const s = typeof input === 'string' ? input : input.toISOString();
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s.trim());
  return m ? m[1] : s;
}

/** Confirmed Plan C top horizontal 8 purchase navigation items */
export const TOP_PURCHASE_NAV = [
  { id: 'A01', label: '购买VPN推荐', href: '/vpn-recommend/' },
  { id: 'A02', label: '机场推荐', href: '/airport-recommend/' },
  { id: 'A03', label: '服务对比', href: '/compare/' },
  { id: 'A04', label: '套餐价格', href: '/pricing/' },
  { id: 'A05', label: '月付方案', href: '/monthly/' },
  { id: 'A06', label: '年付方案', href: '/annual/' },
  { id: 'A07', label: '免费与付费', href: '/free-vs-paid/' },
  { id: 'A08', label: '评测方法', href: '/methodology/' },
] as const;

/** Confirmed Plan C 4x2 scenario cards */
export const SCENE_CARDS = [
  { id: 'B01', label: '手机使用', href: '/scenes/mobile/', desc: 'iOS/Android 权限与切网', icon: 'phone' },
  { id: 'B02', label: '电脑使用', href: '/scenes/desktop/', desc: 'Win/Mac/Linux 安装核对', icon: 'laptop' },
  { id: 'B03', label: '多设备', href: '/scenes/multi-device/', desc: '同时在线与家庭并发', icon: 'devices' },
  { id: 'B04', label: '路由器', href: '/scenes/router/', desc: '型号支持与固件依赖', icon: 'router' },
  { id: 'B05', label: '远程办公', href: '/scenes/remote-work/', desc: '组织合规与连续连接', icon: 'briefcase' },
  { id: 'B06', label: '视频会议', href: '/scenes/meeting/', desc: '延迟、抖动与丢包记录', icon: 'video' },
  { id: 'B07', label: '在线观影', href: '/scenes/streaming/', desc: '账号资格与地区限制', icon: 'play' },
  { id: 'B08', label: '轻度使用', href: '/scenes/light-use/', desc: '低频成本与按量流量', icon: 'feather' },
] as const;
