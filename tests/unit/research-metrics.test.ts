import { describe, expect, it } from 'vitest';
import {
  aggregateDomainHits,
  calculateRankDelta,
  calculateTestSuccessRate,
  calculateTop10Turnover,
} from '@/lib/research-metrics';

describe('research-metrics mandatory counter-examples 01-11', () => {
  it('CE-01 & CE-09: two URLs on same domain = 1 query hit, 2 URL records; excludes ambiguous non-industry results', () => {
    const res = aggregateDomainHits([
      { query: '机场推荐', engine: 'google', market: 'global-zh', language: 'zh-Hans', device: 'desktop', snapshotId: 's1', observedUrl: 'https://a.com/1', canonicalUrl: 'https://a.com/1', hostname: 'a.com', organicRank: 1, resultType: 'organic' },
      { query: '机场推荐', engine: 'google', market: 'global-zh', language: 'zh-Hans', device: 'desktop', snapshotId: 's1', observedUrl: 'https://a.com/2', canonicalUrl: 'https://a.com/2', hostname: 'a.com', organicRank: 2, resultType: 'organic' },
      { query: '机场推荐', engine: 'google', market: 'global-zh', language: 'zh-Hans', device: 'desktop', snapshotId: 's1', observedUrl: 'https://airport.gov/flight', canonicalUrl: 'https://airport.gov/flight', hostname: 'airport.gov', organicRank: 3, resultType: 'organic', isAmbiguousIndustry: true },
    ]);
    expect(res.queryHits).toBe(1);
    expect(res.urlRecords).toBe(2);
    expect(res.excludedAmbiguousCount).toBe(1);
  });

  it('CE-02: only 8 observed items CANNOT calculate full Top10 turnover', () => {
    const res = calculateTop10Turnover(
      ['u1','u2','u3','u4','u5','u6','u7','u8'],
      ['u1','u2','u3','u4','u5','u6','u7','u8','u9','u10']
    );
    expect(res.turnoverRate).toBeNull();
    expect(res.reason).toContain('不足 10 项');
  });

  it('CE-03: two complete Top10 sets sharing 8 URLs => 20% turnover', () => {
    const res = calculateTop10Turnover(
      ['u1','u2','u3','u4','u5','u6','u7','u8','u9','u10'],
      ['u1','u2','u3','u4','u5','u6','u7','u8','u11','u12']
    );
    expect(res.sharedCount).toBe(8);
    expect(res.turnoverRate).toBe(0.2);
  });

  it('CE-04: rank moving from 12 to 5 is +7 improvement', () => {
    const res = calculateRankDelta(
      { rank: 12, market: 'HK', device: 'desktop', engine: 'google' },
      { rank: 5, market: 'HK', device: 'desktop', engine: 'google' }
    );
    expect(res.delta).toBe(7);
    expect(res.direction).toBe('up');
  });

  it('CE-05: failed snapshot yields null rank delta', () => {
    const res = calculateRankDelta(
      { rank: 12, market: 'HK', device: 'desktop', engine: 'google' },
      { rank: null, market: 'HK', device: 'desktop', engine: 'google', failed: true }
    );
    expect(res.delta).toBeNull();
    expect(res.direction).toBe('unknown');
  });

  it('CE-06: mismatched market or device forbids delta calculation', () => {
    const res = calculateRankDelta(
      { rank: 12, market: 'HK', device: 'desktop', engine: 'google' },
      { rank: 5, market: 'SG', device: 'mobile', engine: 'google' }
    );
    expect(res.delta).toBeNull();
    expect(res.direction).toBe('unknown');
  });

  it('CE-10: 8 success, 2 failure, 3 notRun => 80% success rate', () => {
    const res = calculateTestSuccessRate({ success: 8, failure: 2, notRun: 3 });
    expect(res.validExecuted).toBe(10);
    expect(res.successPercent).toBe(80);
    expect(res.notRun).toBe(3);
  });

  it('CE-11: 0 valid executions => unknown (null) success rate', () => {
    const res = calculateTestSuccessRate({ success: 0, failure: 0, notRun: 5 });
    expect(res.successRate).toBeNull();
    expect(res.successPercent).toBeNull();
  });
});
