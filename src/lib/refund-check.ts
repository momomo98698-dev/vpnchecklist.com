/**
 * Refund Condition Checker (pure, channel-segregated, no guarantees).
 * Strictly separates:
 * - Official direct web vs Apple App Store vs Google Play vs third-party reseller.
 * - Cancelling auto-renewal is ALWAYS distinct from requesting/receiving a refund.
 * - Never promises refund approval.
 */

export type PaymentChannel = 'direct_web' | 'apple_app_store' | 'google_play' | 'third_party' | 'unknown';
export type PurchaseType = 'first_purchase' | 'renewal' | 'unknown';

export interface RefundCheckInput {
  channel: PaymentChannel;
  purchaseDate: string; // YYYY-MM-DD
  referenceDate?: string; // YYYY-MM-DD (defaults to today UTC/local passed explicitly in tests)
  productName: string;
  region: string;
  purchaseType: PurchaseType;
  knownWindowDays: number | null;
  applicablePlanConfirmed: boolean | null;
  usageLimitNote?: string;
  termsEffectiveDate?: string;
  termsUrl?: string;
  cancelledAutoRenew?: boolean;
}

export interface RefundCheckResult {
  statusCode:
    | 'channel_unclear'
    | 'cannot_determine'
    | 'possibly_within_window'
    | 'possibly_past_window';
  statusLabel: string;
  daysElapsed: number | null;
  knownConditions: string[];
  pendingLimitations: string[];
  officialEntries: Array<{ label: string; url: string }>;
  cancelVsRefundNote: string;
  disclaimer: string;
}

const CHANNEL_INFO: Record<
  PaymentChannel,
  {
    name: string;
    entries: Array<{ label: string; url: string }>;
    ruleSummary: string;
  }
> = {
  direct_web: {
    name: '官方网站直接购买',
    entries: [
      { label: '取消续费与渠道核对指南', url: '/guides/cancel-subscription/' },
      { label: '退款条件检查专题', url: '/guides/refund/' },
    ],
    ruleSummary: '官网购买适用服务商自身服务条款；续订、加密货币支付、特惠套餐或超出流量限制常有例外。',
  },
  apple_app_store: {
    name: 'Apple App Store',
    entries: [
      { label: 'Apple 账单与订阅官方支持', url: 'https://support.apple.com/zh-cn/billing' },
      { label: 'Apple reportaproblem 退款申请入口', url: 'https://reportaproblem.apple.com/' },
    ],
    ruleSummary: 'Apple 内购/订阅由 Apple 统一管理，不适用服务商官网的“30天退款保证”承诺；审核结果由 Apple 决定。',
  },
  google_play: {
    name: 'Google Play',
    entries: [
      { label: 'Google Play 官方退款说明', url: 'https://support.google.com/googleplay/answer/15574908?hl=zh-Hans' },
      { label: 'Google Play 订阅管理页面', url: 'https://play.google.com/store/account/subscriptions' },
    ],
    ruleSummary: '卸载应用不会取消自动续费；一般购买后 48 小时内可通过 Google Play 提交审核，超过 48 小时通常需联系开发者。',
  },
  third_party: {
    name: '第三方代购/非官方渠道',
    entries: [{ label: '订阅渠道差异指南', url: '/guides/subscription-channels/' }],
    ruleSummary: '第三方渠道通常不受官网退款保证或应用商店保护约束，需核对原订单交易平台规则。',
  },
  unknown: {
    name: '渠道未明确',
    entries: [{ label: '订阅渠道差异指南', url: '/guides/subscription-channels/' }],
    ruleSummary: '尚未确认付款渠道，无法套用任何特定平台的退款时限或申请入口。',
  },
};

function daysBetween(startIso: string, endIso: string): number {
  const s = Date.parse(`${startIso}T00:00:00Z`);
  const e = Date.parse(`${endIso}T00:00:00Z`);
  return Math.floor((e - s) / 86_400_000);
}

export function checkRefundEligibility(input: RefundCheckInput): RefundCheckResult {
  const ch = CHANNEL_INFO[input.channel] ?? CHANNEL_INFO.unknown;
  const knownConditions: string[] = [];
  const pendingLimitations: string[] = [];

  knownConditions.push(`付款渠道：${ch.name}`);
  knownConditions.push(ch.ruleSummary);

  if (input.productName.trim()) knownConditions.push(`产品/套餐：${input.productName.trim()}`);
  if (input.region.trim()) knownConditions.push(`购买地区：${input.region.trim()}`);
  if (input.termsEffectiveDate?.trim()) knownConditions.push(`条款生效日期：${input.termsEffectiveDate.trim()}`);
  if (input.cancelledAutoRenew) {
    knownConditions.push('您已标记“取消自动续费”：请注意这仅停止下期扣款，不等同于已申请退款或退款成功。');
  }

  let daysElapsed: number | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(input.purchaseDate)) {
    const ref = input.referenceDate && /^\d{4}-\d{2}-\d{2}$/.test(input.referenceDate)
      ? input.referenceDate
      : new Date().toISOString().slice(0, 10);
    daysElapsed = daysBetween(input.purchaseDate, ref);
    knownConditions.push(`距购买日期（${input.purchaseDate}）约 ${daysElapsed} 天（参考日期 ${ref}）`);
  }

  if (input.purchaseType === 'renewal') {
    pendingLimitations.push('本次为“续订”扣款：多数商家的首购退款保证仅适用于首次购买，续订可能不适用或窗口更短。');
  } else if (input.purchaseType === 'unknown') {
    pendingLimitations.push('尚未确认属于首次购买还是自动续订，需在订单收据中核对。');
  }

  if (input.applicablePlanConfirmed === false) {
    pendingLimitations.push('您标记当前套餐不在已知退款范围内，可能被例外条款排除。');
  } else if (input.applicablePlanConfirmed === null) {
    pendingLimitations.push('尚未核实该具体套餐是否适用退款条款（如特惠包、一次性流量包或定制套餐）。');
  }

  if (input.usageLimitNote?.trim()) {
    pendingLimitations.push(`使用限制备注：${input.usageLimitNote.trim()}`);
  } else {
    pendingLimitations.push('未填写流量或时长使用限制（部分商家规定超额消耗后不予退款）。');
  }

  if (input.channel === 'apple_app_store') {
    pendingLimitations.push('切勿将官网“30天退款保证”直接套用至 Apple App Store 订单。');
  } else if (input.channel === 'google_play') {
    pendingLimitations.push('切勿将官网条款直接套用至 Google Play 订单；超过 48 小时通常需转交开发者审核。');
  }

  let statusCode: RefundCheckResult['statusCode'];
  let statusLabel: string;

  if (input.channel === 'unknown') {
    statusCode = 'channel_unclear';
    statusLabel = '渠道不明确';
    pendingLimitations.unshift('请先查看银行卡账单/电子收据上的扣款商户名称，区分官网、Apple 还是 Google Play。');
  } else if (daysElapsed === null || daysElapsed < 0) {
    statusCode = 'cannot_determine';
    statusLabel = '不能判断';
    pendingLimitations.unshift('购买日期缺失或晚于参考日期，无法核对是否仍在申请窗口内。');
  } else if (input.knownWindowDays === null || input.knownWindowDays <= 0) {
    // Provide platform-aware caution without promising eligibility
    if (input.channel === 'google_play' && daysElapsed <= 2) {
      statusCode = 'possibly_within_window';
      statusLabel = '可能仍在平台自助审核参考窗口内（需核实）';
      pendingLimitations.unshift('Google Play 一般参考窗口约为 48 小时，实际能否获批仍以 Google 审核为准。');
    } else {
      statusCode = 'cannot_determine';
      statusLabel = '不能判断';
      pendingLimitations.unshift('未提供该产品/渠道的有效退款期限（天数），系统不会猜测退款天数。');
    }
  } else if (daysElapsed <= input.knownWindowDays) {
    statusCode = 'possibly_within_window';
    statusLabel = '可能仍在申请时间范围内';
  } else {
    statusCode = 'possibly_past_window';
    statusLabel = '可能超过已知申请期限';
  }

  const officialEntries = [...ch.entries];
  if (input.termsUrl && /^https?:\/\//.test(input.termsUrl)) {
    officialEntries.unshift({ label: '您填写的官方条款链接', url: input.termsUrl });
  }

  return {
    statusCode,
    statusLabel,
    daysElapsed,
    knownConditions,
    pendingLimitations,
    officialEntries,
    cancelVsRefundNote: '重要区分：取消自动续费仅阻止未来扣款，不会自动退回已支付金额；申请退款也未必自动关闭订阅，建议两步分开核实。',
    disclaimer: '本工具仅做本地规则提示，不代办退款、不连接第三方账户，也不承诺退款必然成功。',
  };
}
