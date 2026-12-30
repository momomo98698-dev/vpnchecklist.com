/**
 * Pure statistical & SERP comparison functions with strict edge-case guardrails.
 * Covers mandatory counter-examples 01..11.
 */

export interface SerpResultRecord {
  query: string;
  engine: string;
  market: string;
  language: string;
  device: string;
  snapshotId: string;
  observedUrl: string;
  canonicalUrl: string;
  hostname: string;
  organicRank: number | null;
  resultType: 'organic' | 'ad' | 'ai_overview' | 'video' | 'qa';
  isAmbiguousIndustry?: boolean;
}

/** Counter-example 01 & 09: Same query + same domain with 2 URLs counts as 1 query hit, 2 URL records; excludes ambiguous non-industry results. */
export function aggregateDomainHits(results: SerpResultRecord[]): {
  queryHits: number;
  urlRecords: number;
  excludedAmbiguousCount: number;
} {
  const hitKeys = new Set<string>();
  const urlKeys = new Set<string>();
  let excludedAmbiguousCount = 0;

  for (const r of results) {
    if (r.isAmbiguousIndustry) {
      excludedAmbiguousCount += 1;
      continue;
    }
    if (r.resultType !== 'organic') continue;
    hitKeys.add(`${r.snapshotId}::${r.query}::${r.hostname.toLowerCase()}`);
    urlKeys.add(`${r.snapshotId}::${r.query}::${r.canonicalUrl}`);
  }
  return {
    queryHits: hitKeys.size,
    urlRecords: urlKeys.size,
    excludedAmbiguousCount,
  };
}

/** Counter-example 02 & 03: Top-10 churn requires COMPLETE 10-item snapshots on both periods. */
export function calculateTop10Turnover(
  prevTop: string[],
  currTop: string[]
): { turnoverRate: number | null; sharedCount: number; reason: string | null } {
  const prevUnique = Array.from(new Set(prevTop));
  const currUnique = Array.from(new Set(currTop));
  if (prevUnique.length < 10 || currUnique.length < 10) {
    return {
      turnoverRate: null,
      sharedCount: prevUnique.filter((u) => currUnique.includes(u)).length,
      reason: `样本不完整（上期 ${prevUnique.length} 项，本期 ${currUnique.length} 项），不足 10 项禁止计算完整 Top10 更替率或退出率。`,
    };
  }
  const prev10 = prevUnique.slice(0, 10);
  const curr10 = currUnique.slice(0, 10);
  const sharedCount = prev10.filter((u) => curr10.includes(u)).length;
  return {
    turnoverRate: Math.round(((10 - sharedCount) / 10) * 1000) / 1000,
    sharedCount,
    reason: null,
  };
}

/** Counter-examples 04, 05, 06: Rank delta strictly requires matching market/device/engine and non-failed snapshots. */
export function calculateRankDelta(
  prev: { rank: number | null; market: string; device: string; engine: string; failed?: boolean },
  curr: { rank: number | null; market: string; device: string; engine: string; failed?: boolean }
): { delta: number | null; direction: 'up' | 'down' | 'flat' | 'unknown'; reason: string | null } {
  if (prev.failed || curr.failed || prev.rank === null || curr.rank === null) {
    return { delta: null, direction: 'unknown', reason: '存在采样失败或无有效自然排名，变化值为 null。' };
  }
  if (prev.market !== curr.market || prev.device !== curr.device || prev.engine !== curr.engine) {
    return { delta: null, direction: 'unknown', reason: '市场、设备或搜索引擎口径不一致，禁止计算升降。' };
  }
  // Improvement from 12 to 5 yields +7
  const delta = prev.rank - curr.rank;
  return {
    delta,
    direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    reason: null,
  };
}

/** Counter-examples 10 & 11: Test success rate = successes / (successes + failures); notRun excluded from denominator. */
export function calculateTestSuccessRate(counts: {
  success: number;
  failure: number;
  notRun: number;
}): {
  validExecuted: number;
  successRate: number | null;
  successPercent: number | null;
  notRun: number;
} {
  const validExecuted = counts.success + counts.failure;
  if (validExecuted <= 0) {
    return { validExecuted: 0, successRate: null, successPercent: null, notRun: counts.notRun };
  }
  const rate = counts.success / validExecuted;
  return {
    validExecuted,
    successRate: Math.round(rate * 10000) / 10000,
    successPercent: Math.round(rate * 1000) / 10,
    notRun: counts.notRun,
  };
}
