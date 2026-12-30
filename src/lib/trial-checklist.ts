/**
 * Core VPN Trial Checklist Logic (pure, deterministic, affiliate-independent).
 * Strictly enforces:
 * - Four states: pass (满足) | fail (不满足) | unverified (未验证) | na (不适用)
 * - Two levels: required (必要项) | optional (可选项)
 * - Progress = (pass + fail) / (total - na). Returns null when applicable denominator is 0.
 * - Required item failure can NEVER be offset by optional passes.
 * - Unverified items NEVER auto-pass.
 * - Zero dependency on promotional/commission state.
 */

export type CheckStatus = 'pass' | 'fail' | 'unverified' | 'na';
export type CheckLevel = 'required' | 'optional';

export interface ChecklistItemDef {
  id: string;
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  stageTitle: string;
  label: string;
  hint: string;
  level: CheckLevel;
  knowledgeUrl?: string;
  knowledgeLabel?: string;
}

export interface ChecklistEvaluation {
  applicableCount: number;
  judgedCount: number;
  passCount: number;
  failCount: number;
  unverifiedCount: number;
  naCount: number;
  /** null when applicableCount === 0 */
  progressRatio: number | null;
  progressPercent: number | null;
  requiredFailures: ChecklistItemDef[];
  requiredUnverified: ChecklistItemDef[];
  optionalFailures: ChecklistItemDef[];
  optionalUnverified: ChecklistItemDef[];
  confirmedItems: ChecklistItemDef[];
  conclusionCode:
    | 'insufficient_info'
    | 'required_failed'
    | 'not_recommended'
    | 'needs_verification'
    | 'existing_sufficient'
    | 'continue_considering';
  conclusionLabel: string;
  nextSteps: string[];
  disclaimer: string;
}

export const STAGE_META: Array<{
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  shortDesc: string;
  links: Array<{ label: string; href: string }>;
}> = [
  {
    stage: 1,
    title: '明确需求',
    shortDesc: '先确认真实使用场景、设备与可接受限制，再看服务条款。',
    links: [{ label: '隐私政策', href: '/guides/privacy/' }],
  },
  {
    stage: 2,
    title: '准备与安装',
    shortDesc: '核对客户端官方来源、系统架构兼容与权限范围。',
    links: [{ label: '客户端', href: '/clients/' }],
  },
  {
    stage: 3,
    title: '连接测试',
    shortDesc: '在真实常用网络与多时段记录首次连接、延迟与失败原因。',
    links: [{ label: '连接测试', href: '/guides/connection-test/' }],
  },
  {
    stage: 4,
    title: '安全与保护',
    shortDesc: '阅读隐私声明、核实日志说明与断线保护适用版本。',
    links: [{ label: '断线保护', href: '/guides/kill-switch/' }],
  },
  {
    stage: 5,
    title: '账户与订阅',
    shortDesc: '分开核对首次实付、续费总额、取消入口与退款窗口。',
    links: [
      { label: '取消续费', href: '/guides/cancel-subscription/' },
      { label: '退款条件', href: '/guides/refund/' },
    ],
  },
  {
    stage: 6,
    title: '合规与渠道',
    shortDesc: '确认审计范围、组织合规要求、付款渠道与支持方式。',
    links: [
      { label: '日志审计', href: '/guides/no-logs-audit/' },
      { label: '订阅渠道', href: '/guides/subscription-channels/' },
    ],
  },
];

export const DEFAULT_CHECKLIST_ITEMS: ChecklistItemDef[] = [
  // Stage 1: 明确需求
  { id: 's1-scene', stage: 1, stageTitle: '明确需求', label: '已明确核心使用场景', hint: '例如手机通勤、远程办公、视频会议或偶尔备用，避免为不需要的功能付费。', level: 'required' },
  { id: 's1-device', stage: 1, stageTitle: '明确需求', label: '已列出全部目标设备及系统版本', hint: '记录 Windows/macOS/Linux/iOS/Android/路由器型号与架构。', level: 'required' },
  { id: 's1-budget', stage: 1, stageTitle: '明确需求', label: '已设定可接受的首付及长期预算上限', hint: '区分单次试验预算和12/24个月总支出上限。', level: 'required' },
  { id: 's1-purpose', stage: 1, stageTitle: '明确需求', label: '已明确本次试用的验证目标', hint: '写下1–3个可判断成败的具体任务。', level: 'optional' },
  { id: 's1-payment-pref', stage: 1, stageTitle: '明确需求', label: '已确认付款方式偏好（月付/按量/年付）', hint: '首次试用优先低沉没成本选项。', level: 'optional' },
  { id: 's1-must-have', stage: 1, stageTitle: '明确需求', label: '已列出不可妥协的必要条件', hint: '例如同时在线设备数、无需绑卡或独立客户端。', level: 'required' },
  { id: 's1-limits', stage: 1, stageTitle: '明确需求', label: '已确认可接受的限制条件', hint: '例如流量上限、单地区节点或无电话客服。', level: 'optional' },

  // Stage 2: 准备与安装
  { id: 's2-official', stage: 2, stageTitle: '准备与安装', label: '客户端来自官方仓库或正规应用商店', hint: '核对开发者签名与包名，切勿安装来历不明的同名包。', level: 'required', knowledgeUrl: '/clients/', knowledgeLabel: '客户端' },
  { id: 's2-os-ver', stage: 2, stageTitle: '准备与安装', label: '官方明确支持当前系统与芯片架构', hint: '区分 x64/ARM64、Android ABI 与 OpenWrt 固件分支。', level: 'required', knowledgeUrl: '/clients/', knowledgeLabel: '客户端' },
  { id: 's2-sub-source', stage: 2, stageTitle: '准备与安装', label: '已核对订阅来源与输入格式兼容', hint: '区分独立 VPN 账户登录与第三方订阅链接格式。', level: 'required' },
  { id: 's2-permissions', stage: 2, stageTitle: '准备与安装', label: '已检查安装与运行时请求的权限范围', hint: '确认是否仅申请必要网络/VPN 配置权限。', level: 'optional', knowledgeUrl: '/guides/privacy/', knowledgeLabel: '隐私政策' },
  { id: 's2-launch', stage: 2, stageTitle: '准备与安装', label: '客户端可正常安装、启动且无明显异常弹窗', hint: '记录版本号与启动后状态。', level: 'required' },

  // Stage 3: 连接测试
  { id: 's3-first-conn', stage: 3, stageTitle: '连接测试', label: '首次连接成功建立', hint: '仅记录实际观察，未测试保持“未验证”。', level: 'required', knowledgeUrl: '/guides/connection-test/', knowledgeLabel: '连接测试' },
  { id: 's3-conn-time', stage: 3, stageTitle: '连接测试', label: '连接耗时符合个人预期', hint: '在笔记中记录大致秒数及接入网络类型。', level: 'optional' },
  { id: 's3-multi-slot', stage: 3, stageTitle: '连接测试', label: '已在至少两个不同时间段复测', hint: '例如白天非高峰与晚间常用时段，单次成功不代表稳定。', level: 'required', knowledgeUrl: '/guides/connection-test/', knowledgeLabel: '连接测试' },
  { id: 's3-core-task', stage: 3, stageTitle: '连接测试', label: '日常核心任务可顺利完成', hint: '例如邮件、文档协作、音视频通话等实际场景。', level: 'required' },
  { id: 's3-metrics', stage: 3, stageTitle: '连接测试', label: '已自愿记录延迟、抖动或吞吐观察值', hint: '注明测速工具、目标地区与 Wi-Fi/蜂窝条件。', level: 'optional' },
  { id: 's3-failures', stage: 3, stageTitle: '连接测试', label: '已记录连接失败次数及原因现象', hint: '区分超时、DNS异常、锁屏中断或账号限制。', level: 'optional' },
  { id: 's3-env', stage: 3, stageTitle: '连接测试', label: '已注明本次测试的网络环境与时间', hint: '保留时区、运营商、设备与软件版本以便对比。', level: 'optional' },

  // Stage 4: 安全与保护
  { id: 's4-privacy-doc', stage: 4, stageTitle: '安全与保护', label: '隐私政策页面可公开查阅且有生效日期', hint: '检查是否写明收集字段、保存期限与共享对象。', level: 'required', knowledgeUrl: '/guides/privacy/', knowledgeLabel: '隐私政策' },
  { id: 's4-logs-basis', stage: 4, stageTitle: '安全与保护', label: '“无日志”声明有明确条款或审计依据', hint: '区分营销口号、隐私条款与限定范围的独立审计。', level: 'optional', knowledgeUrl: '/guides/no-logs-audit/', knowledgeLabel: '日志审计' },
  { id: 's4-killswitch-doc', stage: 4, stageTitle: '安全与保护', label: '断线保护（Kill Switch）有官方版本说明', hint: '核对适用系统、默认状态与局限说明。', level: 'optional', knowledgeUrl: '/guides/kill-switch/', knowledgeLabel: '断线保护' },
  { id: 's4-perm-match', stage: 4, stageTitle: '安全与保护', label: '软件实际权限符合个人隐私预期', hint: '不要求无合理用途的通讯录、定位或文件读取权限。', level: 'required' },
  { id: 's4-verified-claims', stage: 4, stageTitle: '安全与保护', label: '关键安全声明已找到可核查依据', hint: '避免把“标称加密”等同于绝对匿名。', level: 'optional' },
  { id: 's4-unknown-noted', stage: 4, stageTitle: '安全与保护', label: '已记录无法核实的安全或技术条件', hint: '未知条件须保留为待核实，不得当作已通过。', level: 'optional' },

  // Stage 5: 账户与订阅
  { id: 's5-first-pay', stage: 5, stageTitle: '账户与订阅', label: '已确认首次实际支付金额与币种', hint: '核对税费、手续费与真实计费周期，年付折算不等于可月付。', level: 'required', knowledgeUrl: '/tools/cost/', knowledgeLabel: '费用试算' },
  { id: 's5-auto-renew', stage: 5, stageTitle: '账户与订阅', label: '已确认是否开启自动续费', hint: '区分连续订阅与一次性购买/手动续购。', level: 'required', knowledgeUrl: '/guides/cancel-subscription/', knowledgeLabel: '取消续费' },
  { id: 's5-renewal-price', stage: 5, stageTitle: '账户与订阅', label: '已核对后续续费总额（而非仅看首期价）', hint: '未知续费价不得默认沿用首期折扣。', level: 'required', knowledgeUrl: '/tools/cost/', knowledgeLabel: '费用试算' },
  { id: 's5-renewal-cycle', stage: 5, stageTitle: '账户与订阅', label: '已核对续费周期与扣款日期规则', hint: '注意购买日起算 30 天与自然月差异。', level: 'optional' },
  { id: 's5-cancel-path', stage: 5, stageTitle: '账户与订阅', label: '已确认实际有效的取消订阅入口', hint: '官网、Apple App Store 与 Google Play 渠道不可混用。', level: 'required', knowledgeUrl: '/guides/cancel-subscription/', knowledgeLabel: '取消续费' },
  { id: 's5-refund-window', stage: 5, stageTitle: '账户与订阅', label: '已核对退款申请期限与开始计算时间', hint: '区分首次购买与续订，记录官方条款生效日。', level: 'required', knowledgeUrl: '/guides/refund/', knowledgeLabel: '退款条件' },
  { id: 's5-refund-limits', stage: 5, stageTitle: '账户与订阅', label: '已核对退款例外条款（流量/支付方式等）', hint: '例如特殊套餐不参与、加密货币不退原路或超额流量限制。', level: 'optional', knowledgeUrl: '/tools/refund-check/', knowledgeLabel: '退款核对' },
  { id: 's5-channel', stage: 5, stageTitle: '账户与订阅', label: '已明确购买与账单管理渠道', hint: '记录订单所属渠道并保存收据日期。', level: 'required', knowledgeUrl: '/guides/subscription-channels/', knowledgeLabel: '订阅渠道' },

  // Stage 6: 合规与渠道
  { id: 's6-tos', stage: 6, stageTitle: '合规与渠道', label: '已阅读服务条款与禁止用途说明', hint: '核对共享账号、并发限制与违规停号条款。', level: 'required' },
  { id: 's6-limits', stage: 6, stageTitle: '合规与渠道', label: '已确认流量倍率、重置规则及使用限制', hint: '高倍率节点会加快消耗名义流量额度。', level: 'optional' },
  { id: 's6-org-policy', stage: 6, stageTitle: '合规与渠道', label: '确认符合所在学校/企业/组织网络要求', hint: '受管设备安装代理软件前须先征得管理员同意。', level: 'required' },
  { id: 's6-audit-scope', stage: 6, stageTitle: '合规与渠道', label: '若参考独立审计，已核对其范围与日期', hint: '历史某次审计不等于当前所有客户端永久无日志。', level: 'optional', knowledgeUrl: '/guides/no-logs-audit/', knowledgeLabel: '日志审计' },
  { id: 's6-contact', stage: 6, stageTitle: '合规与渠道', label: '已确认真实可用的支持或工单联系方式', hint: '核对是否有正式邮箱、工单或官方帮助中心。', level: 'optional' },
  { id: 's6-correction', stage: 6, stageTitle: '合规与渠道', label: '已确认账单争议或条款变更后的反馈入口', hint: '保留条款截图或保存核对日期以备查证。', level: 'optional' },
];

export function evaluateChecklist(
  statuses: Record<string, CheckStatus>,
  items: ChecklistItemDef[] = DEFAULT_CHECKLIST_ITEMS,
  options?: { existingServiceSufficient?: boolean }
): ChecklistEvaluation {
  const requiredFailures: ChecklistItemDef[] = [];
  const requiredUnverified: ChecklistItemDef[] = [];
  const optionalFailures: ChecklistItemDef[] = [];
  const optionalUnverified: ChecklistItemDef[] = [];
  const confirmedItems: ChecklistItemDef[] = [];

  let passCount = 0;
  let failCount = 0;
  let unverifiedCount = 0;
  let naCount = 0;

  for (const item of items) {
    const st: CheckStatus = statuses[item.id] ?? 'unverified';
    if (st === 'na') {
      naCount += 1;
      continue;
    }
    if (st === 'pass') {
      passCount += 1;
      confirmedItems.push(item);
    } else if (st === 'fail') {
      failCount += 1;
      if (item.level === 'required') requiredFailures.push(item);
      else optionalFailures.push(item);
    } else {
      unverifiedCount += 1;
      if (item.level === 'required') requiredUnverified.push(item);
      else optionalUnverified.push(item);
    }
  }

  const applicableCount = items.length - naCount;
  const judgedCount = passCount + failCount;
  const progressRatio = applicableCount === 0 ? null : judgedCount / applicableCount;
  const progressPercent = progressRatio === null ? null : Math.round(progressRatio * 100);

  let conclusionCode: ChecklistEvaluation['conclusionCode'];
  let conclusionLabel: string;
  const nextSteps: string[] = [];

  if (options?.existingServiceSufficient) {
    conclusionCode = 'existing_sufficient';
    conclusionLabel = '现有服务已满足需求';
    nextSteps.push('暂无需更换或新增订阅，保留本次记录以便续费前复核。');
  } else if (applicableCount === 0 || judgedCount === 0) {
    conclusionCode = 'insufficient_info';
    conclusionLabel = '没有足够信息判断';
    nextSteps.push('先在阶段一完成需求、设备与预算判断，再逐项标记“满足/不满足”。');
  } else if (requiredFailures.length > 0) {
    conclusionCode = 'required_failed';
    conclusionLabel = requiredFailures.length >= 2 ? '暂不建议购买' : '必要条件不满足';
    nextSteps.push(`优先处理未满足的 ${requiredFailures.length} 项必要条件，必要项失败不能被可选项通过抵消。`);
    if (requiredFailures.some((i) => i.stage === 5)) {
      nextSteps.push('前往费用试算与退款条件核对工具重新确认扣款与退订条款。');
    } else {
      nextSteps.push('记录不满足的具体原因，并考虑对比其他更匹配的服务类型或保持观察。');
    }
  } else if (requiredUnverified.length > 0 || optionalUnverified.length > 0) {
    conclusionCode = 'needs_verification';
    conclusionLabel = '仍需补充验证';
    if (requiredUnverified.length > 0) {
      nextSteps.push(`尚有 ${requiredUnverified.length} 项必要条件未验证，未验证项不会自动视为通过。`);
    }
    if (optionalUnverified.length > 0) {
      nextSteps.push(`另有 ${optionalUnverified.length} 项可选条件待确认，建议结合个人试用笔记补充观察记录。`);
    }
  } else if (optionalFailures.length > 0) {
    conclusionCode = 'not_recommended';
    conclusionLabel = '仍需补充验证（存在未满足可选项）';
    nextSteps.push(`必要条件已全部满足，但仍有 ${optionalFailures.length} 项可选项不满足，请权衡是否接受这些限制。`);
  } else {
    conclusionCode = 'continue_considering';
    conclusionLabel = '可以继续考虑';
    nextSteps.push('所有适用检查项均已完成判断且满足，建议在正式续费或大额年付前保留官方条款截图与退款截止日期。');
  }

  return {
    applicableCount,
    judgedCount,
    passCount,
    failCount,
    unverifiedCount,
    naCount,
    progressRatio,
    progressPercent,
    requiredFailures,
    requiredUnverified,
    optionalFailures,
    optionalUnverified,
    confirmedItems,
    conclusionCode,
    conclusionLabel,
    nextSteps,
    disclaimer: '本清单仅基于您自行录入的状态进行本地规则汇总，不保证任何服务绝对安全、可退款、长期稳定或可用，且不受任何商业推广影响。',
  };
}
