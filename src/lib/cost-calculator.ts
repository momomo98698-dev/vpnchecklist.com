/**
 * Cost & Renewal Calculator (pure cash-event model, affiliate-independent).
 * Unified boundary rule: [startDate, endDate) — start inclusive, end exclusive.
 * Calendar-month arithmetic handles month-ends (e.g. Jan 31 + 1 month -> Feb 28/29) and leap years.
 * Separate currencies strictly; NEVER assume unknown renewal equals promotional first payment;
 * NEVER classify non-monthly-eligible annual plan average as single-month purchasable price.
 */

export interface CostScenarioInput {
  currency: string; // e.g. 'CNY', 'USD', 'HKD'
  paymentDate: string; // YYYY-MM-DD
  firstPaymentAmount: number;
  firstPeriodMonths: number; // integer >= 1
  singleMonthPurchasable: boolean;
  /** null means UNKNOWN — strictly never silently defaulted to firstPaymentAmount */
  renewalTotalAmount: number | null;
  renewalPeriodMonths: number | null;
  autoRenew: boolean | null;
  bonusMonths?: number;
  taxAmount?: number;
  confirmedDiscount?: number;
  horizonMonths?: number; // default 24
}

export interface PaymentEvent {
  index: number;
  date: string; // YYYY-MM-DD
  type: 'initial' | 'renewal';
  periodMonths: number;
  amount: number | null;
  currency: string;
  note: string;
}

export interface CostCalculationResult {
  currency: string;
  singleMonthPurchasable: boolean;
  firstActualPayment: number;
  firstEffectiveMonths: number;
  firstMonthlyAverage: number;
  /** null if renewalTotalAmount or renewalPeriodMonths unknown */
  renewalMonthlyAverage: number | null;
  firstRenewalDate: string;
  /** null if renewal cost is unknown when a renewal falls inside [start, start + 12m) */
  total12Months: number | null;
  known12MonthsSubtotal: number;
  missing12MonthsRenewals: number;
  /** null if renewal cost is unknown when a renewal falls inside [start, start + 24m) */
  total24Months: number | null;
  known24MonthsSubtotal: number;
  missing24MonthsRenewals: number;
  /** Custom horizon total */
  horizonMonths: number;
  horizonTotal: number | null;
  horizonKnownSubtotal: number;
  horizonMissingRenewals: number;
  events: PaymentEvent[];
  monthlyEligibilityNotice: string;
  warnings: string[];
  hasUnknownRenewal: boolean;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month1Based: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month1Based - 1];
}

export function parseIsoDate(dateStr: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) {
    throw new Error(`无效日期格式：${dateStr}，请使用 YYYY-MM-DD`);
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new Error(`非法日历日期：${dateStr}`);
  }
  return { year, month, day };
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Add real calendar months, clamping day to last valid day of target month (Jan 31 + 1m -> Feb 28/29). */
export function addCalendarMonths(dateStr: string, monthsToAdd: number): string {
  const { year, month, day } = parseIsoDate(dateStr);
  const totalZeroBased = year * 12 + (month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalZeroBased / 12);
  const targetMonth = (totalZeroBased % 12) + 1;
  const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return formatIsoDate(targetYear, targetMonth, targetDay);
}

/** Round ONLY at final display output */
function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function calculateCostScenario(input: CostScenarioInput): CostCalculationResult {
  const warnings: string[] = [];
  if (!Number.isFinite(input.firstPaymentAmount) || input.firstPaymentAmount < 0) {
    throw new Error('首次实际付款金额必须为非负数');
  }
  if (!Number.isInteger(input.firstPeriodMonths) || input.firstPeriodMonths < 1) {
    throw new Error('首期包含月数必须为正整数');
  }

  const tax = input.taxAmount ?? 0;
  const discount = input.confirmedDiscount ?? 0;
  const bonusMonths = input.bonusMonths ?? 0;
  const horizonMonths = Math.max(1, Math.min(120, Math.round(input.horizonMonths ?? 24)));

  // First actual cash outlay (never negative)
  const firstActual = Math.max(0, input.firstPaymentAmount + tax - discount);
  const firstEffectiveMonths = input.firstPeriodMonths + Math.max(0, bonusMonths);

  if (tax > 0) warnings.push(`已计入税费/手续费 ${round2(tax)} ${input.currency}（仅计入首期，续费税费请核实）`);
  if (discount > 0) warnings.push(`已扣减已确认优惠 ${round2(discount)} ${input.currency}（仅首期生效）`);
  if (bonusMonths > 0) warnings.push(`已计入赠送时长 ${bonusMonths} 个月，首期总覆盖 ${firstEffectiveMonths} 个月`);

  const monthlyEligibilityNotice = input.singleMonthPurchasable
    ? '该方案经确认支持真实单月购买。'
    : '该方案不支持单月购买：折算月均仅供费用对比参考，不得视为单月实付价格或纳入月付榜。';

  // Build cash payment events on [startDate, endExclusive)
  const maxMonths = Math.max(24, horizonMonths);
  const boundary12 = addCalendarMonths(input.paymentDate, 12);
  const boundary24 = addCalendarMonths(input.paymentDate, 24);
  const boundaryHorizon = addCalendarMonths(input.paymentDate, horizonMonths);
  const boundaryMax = addCalendarMonths(input.paymentDate, maxMonths);

  const renewalPeriod = input.renewalPeriodMonths && input.renewalPeriodMonths >= 1
    ? Math.round(input.renewalPeriodMonths)
    : input.firstPeriodMonths;
  const renewalKnown = input.renewalTotalAmount !== null && Number.isFinite(input.renewalTotalAmount) && input.renewalTotalAmount >= 0;

  if (!renewalKnown) {
    warnings.push('续费金额未知：系统严禁默认沿用首期优惠价。后续续费期仅计入已知首期小计，总支出标为未知。');
  }
  if (input.renewalPeriodMonths === null) {
    warnings.push(`续费周期未明确指定，暂按首期周期（${input.firstPeriodMonths}个月）推演扣款节点，请核对商家条款。`);
  }

  const events: PaymentEvent[] = [];
  events.push({
    index: 1,
    date: input.paymentDate,
    type: 'initial',
    periodMonths: firstEffectiveMonths,
    amount: round2(firstActual),
    currency: input.currency,
    note: `首期实际付款（覆盖 ${firstEffectiveMonths} 个月${bonusMonths > 0 ? `，含赠送 ${bonusMonths} 个月` : ''}）`,
  });

  // First renewal falls strictly when initial coverage ends
  let cumulativeMonths = firstEffectiveMonths;
  let nextDate = addCalendarMonths(input.paymentDate, cumulativeMonths);
  const firstRenewalDate = nextDate;
  let evIndex = 2;

  while (nextDate < boundaryMax && evIndex <= 200) {
    events.push({
      index: evIndex,
      date: nextDate,
      type: 'renewal',
      periodMonths: renewalPeriod,
      amount: renewalKnown ? round2(input.renewalTotalAmount!) : null,
      currency: input.currency,
      note: renewalKnown
        ? `第 ${evIndex - 1} 次续费（${renewalPeriod} 个月）`
        : `第 ${evIndex - 1} 次续费（金额未知，未假设沿用首购优惠）`,
    });
    cumulativeMonths += renewalPeriod;
    nextDate = addCalendarMonths(input.paymentDate, cumulativeMonths);
    evIndex += 1;
  }

  function sumWindow(endExclusive: string): { total: number | null; known: number; missing: number } {
    let known = 0;
    let missing = 0;
    for (const ev of events) {
      if (ev.date >= input.paymentDate && ev.date < endExclusive) {
        if (ev.amount === null) missing += 1;
        else known += ev.amount;
      }
    }
    return {
      total: missing > 0 ? null : round2(known),
      known: round2(known),
      missing,
    };
  }

  const w12 = sumWindow(boundary12);
  const w24 = sumWindow(boundary24);
  const wh = sumWindow(boundaryHorizon);

  return {
    currency: input.currency,
    singleMonthPurchasable: input.singleMonthPurchasable,
    firstActualPayment: round2(firstActual),
    firstEffectiveMonths,
    firstMonthlyAverage: round2(firstActual / firstEffectiveMonths),
    renewalMonthlyAverage: renewalKnown ? round2(input.renewalTotalAmount! / renewalPeriod) : null,
    firstRenewalDate,
    total12Months: w12.total,
    known12MonthsSubtotal: w12.known,
    missing12MonthsRenewals: w12.missing,
    total24Months: w24.total,
    known24MonthsSubtotal: w24.known,
    missing24MonthsRenewals: w24.missing,
    horizonMonths,
    horizonTotal: wh.total,
    horizonKnownSubtotal: wh.known,
    horizonMissingRenewals: wh.missing,
    events: events.filter((e) => e.date < boundaryHorizon),
    monthlyEligibilityNotice,
    warnings,
    hasUnknownRenewal: !renewalKnown,
  };
}

export interface CostPlanComparison {
  comparable: boolean;
  reason: string;
  currency: string;
  planATotal12: number | null;
  planBTotal12: number | null;
  diff12BMinusA: number | null;
  planATotal24: number | null;
  planBTotal24: number | null;
  diff24BMinusA: number | null;
  breakEvenMonths: number | null;
  breakEvenNote: string;
}

/**
 * Neutral side-by-side A/B cost comparator (affiliate-independent).
 * Refuses cross-currency arithmetic and refuses guessing unknown renewals.
 */
export function compareCostPlans(a: CostScenarioInput, b: CostScenarioInput): CostPlanComparison {
  const resA = calculateCostScenario(a);
  const resB = calculateCostScenario(b);
  if (a.currency !== b.currency) {
    return {
      comparable: false,
      reason: `币种不同（${a.currency} vs ${b.currency}），在缺乏同日可靠汇率前禁止直接相加减。`,
      currency: `${a.currency}/${b.currency}`,
      planATotal12: resA.total12Months,
      planBTotal12: resB.total12Months,
      diff12BMinusA: null,
      planATotal24: resA.total24Months,
      planBTotal24: resB.total24Months,
      diff24BMinusA: null,
      breakEvenMonths: null,
      breakEvenNote: '跨币种不可直接计算保本使用月数。',
    };
  }

  const diff12 = resA.total12Months !== null && resB.total12Months !== null
    ? round2(resB.total12Months - resA.total12Months)
    : null;
  const diff24 = resA.total24Months !== null && resB.total24Months !== null
    ? round2(resB.total24Months - resA.total24Months)
    : null;

  // Break-even calculation: compare shorter-cycle plan's effective monthly outlay against longer-cycle plan's upfront cash
  const shortIsA = resA.firstEffectiveMonths < resB.firstEffectiveMonths;
  let breakEvenMonths: number | null = null;
  let breakEvenNote = '两方案首期时长相同，无需计算跨周期保本门槛，直接对比总现金支出即可。';

  if (resA.firstEffectiveMonths !== resB.firstEffectiveMonths) {
    const shortRes = shortIsA ? resA : resB;
    const longRes = shortIsA ? resB : resA;
    const shortLabel = shortIsA ? '方案 A' : '方案 B';
    const longLabel = shortIsA ? '方案 B' : '方案 A';
    if (shortRes.firstMonthlyAverage > 0) {
      breakEvenMonths = round2(longRes.firstActualPayment / shortRes.firstMonthlyAverage);
      if (breakEvenMonths <= longRes.firstEffectiveMonths) {
        breakEvenNote = `按 ${shortLabel} 首期折算 ${shortRes.firstMonthlyAverage.toFixed(2)} ${a.currency}/月估算，${longLabel}（首付 ${longRes.firstActualPayment.toFixed(2)} ${a.currency}）至少需稳定满意使用约 ${breakEvenMonths} 个月才跑赢短周期。`;
      } else {
        breakEvenNote = `${longLabel} 首付已高于 ${shortLabel} 同等时长折算成本（理论保本 ${breakEvenMonths} 个月 > 首期 ${longRes.firstEffectiveMonths} 个月），短周期更省钱且更灵活。`;
      }
    } else {
      breakEvenNote = `${shortLabel} 首期实付为 0，无法计算正值保本月份。`;
    }
  }

  return {
    comparable: true,
    reason: '同币种对比（未知续费不参与差额推定）',
    currency: a.currency,
    planATotal12: resA.total12Months,
    planBTotal12: resB.total12Months,
    diff12BMinusA: diff12,
    planATotal24: resA.total24Months,
    planBTotal24: resB.total24Months,
    diff24BMinusA: diff24,
    breakEvenMonths,
    breakEvenNote,
  };
}
