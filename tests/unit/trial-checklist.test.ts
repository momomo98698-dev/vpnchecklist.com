import { describe, expect, it } from 'vitest';
import { DEFAULT_CHECKLIST_ITEMS, evaluateChecklist, type CheckStatus } from '@/lib/trial-checklist';

describe('trial-checklist mandatory counter-examples', () => {
  it('CE-17: required item failure CANNOT be offset by passing all optional items', () => {
    const statuses: Record<string, CheckStatus> = {};
    for (const item of DEFAULT_CHECKLIST_ITEMS) {
      statuses[item.id] = 'pass';
    }
    // Fail a single required item (e.g., official software source)
    statuses['s2-official'] = 'fail';
    const res = evaluateChecklist(statuses);
    expect(res.requiredFailures.length).toBe(1);
    expect(res.conclusionCode).toBe('required_failed');
    expect(res.conclusionLabel).toBe('必要条件不满足');
    expect(res.conclusionCode).not.toBe('continue_considering');
  });

  it('CE-18: unverified items NEVER auto-pass', () => {
    const statuses: Record<string, CheckStatus> = {
      's1-scene': 'pass',
      's1-device': 'pass',
    };
    const res = evaluateChecklist(statuses);
    expect(res.unverifiedCount).toBe(DEFAULT_CHECKLIST_ITEMS.length - 2);
    expect(res.passCount).toBe(2);
    expect(res.conclusionCode).toBe('needs_verification');
    expect(res.progressRatio).toBeCloseTo(2 / DEFAULT_CHECKLIST_ITEMS.length, 5);
  });

  it('CE-19: when all items are not-applicable (denominator 0), progress is unknown (null)', () => {
    const statuses: Record<string, CheckStatus> = {};
    for (const item of DEFAULT_CHECKLIST_ITEMS) {
      statuses[item.id] = 'na';
    }
    const res = evaluateChecklist(statuses);
    expect(res.applicableCount).toBe(0);
    expect(res.progressRatio).toBeNull();
    expect(res.progressPercent).toBeNull();
    expect(res.conclusionCode).toBe('insufficient_info');
  });

  it('supports existing service sufficient conclusion', () => {
    const res = evaluateChecklist({}, DEFAULT_CHECKLIST_ITEMS, { existingServiceSufficient: true });
    expect(res.conclusionCode).toBe('existing_sufficient');
    expect(res.conclusionLabel).toBe('现有服务已满足需求');
  });
});
