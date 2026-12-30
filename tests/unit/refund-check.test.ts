import { describe, expect, it } from 'vitest';
import { checkRefundEligibility } from '@/lib/refund-check';

describe('refund-check mandatory counter-examples', () => {
  it('CE-22: keeps Apple App Store and Google Play rules segregated from direct web', () => {
    const apple = checkRefundEligibility({
      channel: 'apple_app_store',
      purchaseDate: '2026-12-20',
      referenceDate: '2026-12-30',
      productName: '某VPN年付',
      region: 'CN',
      purchaseType: 'first_purchase',
      knownWindowDays: null,
      applicablePlanConfirmed: null,
    });
    expect(apple.officialEntries.some((e) => e.url.includes('apple.com'))).toBe(true);
    expect(apple.pendingLimitations.some((p) => p.includes('Apple App Store'))).toBe(true);
    expect(apple.statusCode).toBe('cannot_determine');

    const gp = checkRefundEligibility({
      channel: 'google_play',
      purchaseDate: '2026-12-29',
      referenceDate: '2026-12-30',
      productName: '某VPN月付',
      region: 'SG',
      purchaseType: 'first_purchase',
      knownWindowDays: null,
      applicablePlanConfirmed: null,
    });
    expect(gp.officialEntries.some((e) => e.url.includes('google.com'))).toBe(true);
    expect(gp.statusLabel).toContain('需核实');
  });

  it('CE-23: cancelling auto-renewal does NOT report refund success', () => {
    const res = checkRefundEligibility({
      channel: 'direct_web',
      purchaseDate: '2026-12-01',
      referenceDate: '2026-12-30',
      productName: '某月付方案',
      region: 'HK',
      purchaseType: 'first_purchase',
      knownWindowDays: 14,
      applicablePlanConfirmed: true,
      cancelledAutoRenew: true,
    });
    expect(res.statusCode).toBe('possibly_past_window');
    expect(res.cancelVsRefundNote).toContain('不会自动退回已支付金额');
    expect(res.knownConditions.some((c) => c.includes('不等同于已申请退款或退款成功'))).toBe(true);
  });

  it('returns channel_unclear when payment channel is unknown', () => {
    const res = checkRefundEligibility({
      channel: 'unknown',
      purchaseDate: '2026-12-28',
      referenceDate: '2026-12-30',
      productName: '',
      region: '',
      purchaseType: 'unknown',
      knownWindowDays: 30,
      applicablePlanConfirmed: null,
    });
    expect(res.statusCode).toBe('channel_unclear');
  });
});
