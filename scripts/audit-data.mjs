import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pubDir = path.join(root, 'src/data/public');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const brands = JSON.parse(fs.readFileSync(path.join(pubDir, 'brands.json'), 'utf-8'));
const plans = JSON.parse(fs.readFileSync(path.join(pubDir, 'plans.json'), 'utf-8'));
const conflicts = JSON.parse(fs.readFileSync(path.join(pubDir, 'conflicts.json'), 'utf-8'));
const summary = JSON.parse(fs.readFileSync(path.join(pubDir, 'data-summary.json'), 'utf-8'));

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

// BRAND-REGISTRY.csv
const brandHeader = ['brandId','name','slug','canonicalPath','group','planCount','offerCount','conflictCount','minMonthlyCny','minAnnualCny','minOneTimeCny','foundedYear','confirmedOn','liveTested'].join(',');
const brandRows = brands.map((b) => [
  b.brandId, b.name, b.slug, b.canonicalPath, b.isPromotionalGroup ? 'promo' : 'non_promo',
  b.planCount, b.offerCount, b.conflictCount, b.minListedMonthlyCny ?? '', b.minListedAnnualCny ?? '',
  b.minOneTimeCny ?? '', b.foundedYear ?? '', b.confirmedOn, 'false',
].map(csvCell).join(','));
fs.writeFileSync(path.join(reportsDir, 'BRAND-REGISTRY.csv'), '\uFEFF' + [brandHeader, ...brandRows].join('\n'), 'utf-8');

// PLAN-REGISTRY.csv
const planHeader = ['planRowId','brandId','planName','rawPriceCycle','rawQuota','resetRule','splitQuoteCount','isDualValueConflict','isCustomDisplay'].join(',');
const planRows = plans.map((p) => [
  p.planRowId, p.brandId, p.planName, p.rawPriceCycle, p.rawQuota,
  p.quota?.resetRule ?? 'unknown', p.splitQuoteCount, p.isDualValueConflict, p.isCustomDisplay,
].map(csvCell).join(','));
fs.writeFileSync(path.join(reportsDir, 'PLAN-REGISTRY.csv'), '\uFEFF' + [planHeader, ...planRows].join('\n'), 'utf-8');

// FACT-CONFLICTS.json
fs.writeFileSync(path.join(reportsDir, 'FACT-CONFLICTS.json'), JSON.stringify({
  generatedAt: '2026-12-30',
  totalRows: plans.length,
  dualValueCount: conflicts.length,
  ruleDetectionRate: `${((conflicts.length / plans.length) * 100).toFixed(2)}%`,
  note: '仅代表本批文本规则检出率，不代表行业平均错误率。',
  conflicts,
}, null, 2), 'utf-8');

// CONSUMER-TRANSPARENCY-RESEARCH.json
const fieldKeys = ['firstPayment','renewalRule','minBillingCycle','trialCondition','refundPolicy','cancelEntry','deviceLimit','privacyPolicy','updatedAt'];
const fieldBreakdown = {};
for (const k of fieldKeys) {
  fieldBreakdown[k] = { verifiable: 0, conflict: 0, unknown: 0, denominator: 79 };
  for (const b of brands) {
    const st = b.evidenceCoverage.fields[k];
    fieldBreakdown[k][st] = (fieldBreakdown[k][st] || 0) + 1;
  }
}
fs.writeFileSync(path.join(reportsDir, 'CONSUMER-TRANSPARENCY-RESEARCH.json'), JSON.stringify({
  researchId: 'RES-001',
  frozenOn: summary.confirmedOn,
  sampleSize: 79,
  fieldsPerBrand: 9,
  totalDenominator: summary.transparencySummary.totalDenominator,
  totals: summary.transparencySummary,
  fieldBreakdown,
  disclaimer: '资料完整度不等于产品质量、速度或安全性。',
}, null, 2), 'utf-8');

console.log('[data:audit] Exported BRAND-REGISTRY.csv, PLAN-REGISTRY.csv, FACT-CONFLICTS.json, CONSUMER-TRANSPARENCY-RESEARCH.json');
