import { describe, expect, it } from 'vitest';
import { addCalendarMonths, calculateCostScenario, compareCostPlans } from '@/lib/cost-calculator';
import { calculateBilledTraffic, gibToDecimalGb } from '@/lib/metering';

describe('cost-calculator & metering mandatory counter-examples', () => {
  it('CE-12: 96 CNY/year non-monthly-eligible shows first=96, avg=8, NOT monthly eligible', () => {
    const res = calculateCostScenario({
      currency: 'CNY',
      paymentDate: '2026-01-01',
      firstPaymentAmount: 96,
      firstPeriodMonths: 12,
      singleMonthPurchasable: false,
      renewalTotalAmount: null,
      renewalPeriodMonths: 12,
      autoRenew: null,
    });
    expect(res.firstActualPayment).toBe(96);
    expect(res.firstMonthlyAverage).toBe(8);
    expect(res.singleMonthPurchasable).toBe(false);
    expect(res.monthlyEligibilityNotice).toContain('不得视为单月实付价格');
  });

  it('CE-20: first 96 CNY/12m + renewal 144 CNY/12m -> 12m=96, 24m=240 under [start, end)', () => {
    const res = calculateCostScenario({
      currency: 'CNY',
      paymentDate: '2026-01-01',
      firstPaymentAmount: 96,
      firstPeriodMonths: 12,
      singleMonthPurchasable: false,
      renewalTotalAmount: 144,
      renewalPeriodMonths: 12,
      autoRenew: true,
    });
    expect(res.total12Months).toBe(96);
    expect(res.total24Months).toBe(240);
    expect(res.firstRenewalDate).toBe('2027-01-01');
    expect(res.events).toHaveLength(2);
  });

  it('CE-21: unknown renewal MUST NOT assume promotional first payment repeats', () => {
    const res = calculateCostScenario({
      currency: 'CNY',
      paymentDate: '2026-01-01',
      firstPaymentAmount: 96,
      firstPeriodMonths: 12,
      singleMonthPurchasable: false,
      renewalTotalAmount: null,
      renewalPeriodMonths: 12,
      autoRenew: true,
    });
    expect(res.total12Months).toBe(96);
    expect(res.total24Months).toBeNull();
    expect(res.known24MonthsSubtotal).toBe(96);
    expect(res.missing24MonthsRenewals).toBe(1);
    expect(res.renewalMonthlyAverage).toBeNull();
  });

  it('handles leap years and month-end calendar arithmetic properly', () => {
    expect(addCalendarMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addCalendarMonths('2025-01-31', 1)).toBe('2025-02-28');
    expect(addCalendarMonths('2026-03-31', 1)).toBe('2026-04-30');
  });

  it('CE-13 & CE-14: 10GB x 2 = 20GB billed; already-billed 20GB NOT multiplied again', () => {
    const r1 = calculateBilledTraffic({ amountGb: 10, multiplier: 2, alreadyBilled: false });
    expect(r1.billedGb).toBe(20);
    const r2 = calculateBilledTraffic({ amountGb: 20, multiplier: 2, alreadyBilled: true });
    expect(r2.billedGb).toBe(20);
    expect(r2.appliedMultiplier).toBeNull();
  });

  it('keeps missing multiplier null instead of assuming 1x', () => {
    const r = calculateBilledTraffic({ amountGb: 10, multiplier: null, alreadyBilled: false });
    expect(r.billedGb).toBeNull();
    expect(r.warning).not.toBeNull();
  });

  it('converts GiB to decimal GB accurately (1 GiB = 1.073741824 GB)', () => {
    expect(gibToDecimalGb(1)).toBeCloseTo(1.0737, 4);
    expect(gibToDecimalGb(100)).toBeCloseTo(107.3742, 4);
  });

  it('compares A/B plans with break-even months and rejects cross-currency diffs', () => {
    const annual = {
      currency: 'CNY',
      paymentDate: '2026-01-01',
      firstPaymentAmount: 96,
      firstPeriodMonths: 12,
      singleMonthPurchasable: false,
      renewalTotalAmount: 144,
      renewalPeriodMonths: 12,
      autoRenew: true,
    };
    const monthly = {
      currency: 'CNY',
      paymentDate: '2026-01-01',
      firstPaymentAmount: 18,
      firstPeriodMonths: 1,
      singleMonthPurchasable: true,
      renewalTotalAmount: 18,
      renewalPeriodMonths: 1,
      autoRenew: false,
    };
    const cmp = compareCostPlans(annual, monthly);
    expect(cmp.comparable).toBe(true);
    expect(cmp.breakEvenMonths).toBeCloseTo(5.33, 2);
    expect(cmp.diff12BMinusA).toBe(120); // 216 - 96

    const cross = compareCostPlans(annual, { ...monthly, currency: 'USD' });
    expect(cross.comparable).toBe(false);
    expect(cross.diff12BMinusA).toBeNull();
    expect(cross.breakEvenMonths).toBeNull();
  });
});
