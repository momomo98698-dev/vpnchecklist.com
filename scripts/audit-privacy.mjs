import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const promoEnabled = process.env.PROMO_ENABLED !== 'false';
const errors = [];

function walkFiles(dir, skipDirs = new Set()) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(p, skipDirs));
    else out.push(p);
  }
  return out;
}

// 1. Check zero machine-local home absolute paths in repo src/scripts/docs/reports/dist
const localPathPattern = new RegExp('\\x2fUsers\\x2f[A-Za-z0-9._-]+');
const repoFiles = [
  ...walkFiles(path.join(root, 'src')),
  ...walkFiles(path.join(root, 'scripts')),
  ...walkFiles(path.join(root, 'tests')),
  ...walkFiles(path.join(root, 'docs')),
];
let localPathHits = 0;
for (const f of repoFiles) {
  if (!/\.(ts|tsx|js|mjs|astro|md|json|css|py|html)$/i.test(f)) continue;
  const txt = fs.readFileSync(f, 'utf-8');
  if (localPathPattern.test(txt)) {
    localPathHits += 1;
    errors.push(`Machine-local absolute path found in ${path.relative(root, f)}`);
  }
}

// 2. Scan dist/ for forbidden artifacts, test markers, raw DB dumps, and commercial link hygiene
const distFiles = walkFiles(distDir);
let rawArtifactLeaks = 0;
let promoLinksFound = 0;
let promoBadRel = 0;
let nonPromoAffiliateLeaks = 0;

const commPath = path.join(root, 'private/database/commercial-links.json');
const commMap = fs.existsSync(commPath) ? JSON.parse(fs.readFileSync(commPath, 'utf-8')) : {};
const affiliateUrls = Object.entries(commMap).map(([bid, rec]) => ({ bid, url: rec.affiliateUrl }));

for (const f of distFiles) {
  const rel = path.relative(distDir, f);
  if (/\.(sqlite|sqlite3|db|py|env)$/i.test(rel) || rel.includes('commercial-links.json') || rel.includes('KEYWORD-MASTER.csv') || rel.includes('STRATEGIC-TERM-COVERAGE.csv') || rel.includes('KEYWORD-LAYER-COVERAGE.csv') || rel.includes('private/reports')) {
    rawArtifactLeaks += 1;
    errors.push(`Forbidden private file leaked into dist/: ${rel}`);
    continue;
  }
  if (!/\.(html|js|mjs|json|css|xml|txt)$/i.test(rel)) continue;
  const txt = fs.readFileSync(f, 'utf-8');

  if (localPathPattern.test(txt)) {
    localPathHits += 1;
    errors.push(`Machine-local path in dist/${rel}`);
  }
  if (txt.includes('SYNTHETIC_BENCHMARK')) {
    rawArtifactLeaks += 1;
    errors.push(`Synthetic benchmark marker leaked into dist/${rel}`);
  }

  for (const { bid, url } of affiliateUrls) {
    if (txt.includes(url)) {
      promoLinksFound += 1;
      if (!promoEnabled) {
        errors.push(`PROMO_ENABLED=false leak: affiliate URL (${bid}) found in dist/${rel}`);
      }
      // Ensure non-promo brand pages (jc-035..079) NEVER contain affiliate URLs
      if (/brands\/jc-0(?:3[5-9]|[4-7]\d)/.test(rel)) {
        nonPromoAffiliateLeaks += 1;
        errors.push(`Non-promo brand page dist/${rel} contains affiliate URL (${bid})!`);
      }
      if (rel.endsWith('.html')) {
        const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`<a\\b[^>]*href="${escaped}"[^>]*>`, 'gi');
        for (const m of txt.matchAll(re)) {
          if (!/rel="[^"]*nofollow[^"]*sponsored[^"]*noopener/i.test(m[0])) {
            promoBadRel += 1;
            errors.push(`Promo link (${bid}) in dist/${rel} missing rel="nofollow sponsored noopener"`);
          }
        }
      }
    }
  }
}

const privReport = {
  generatedAt: '2026-12-30',
  promoEnabled,
  distFileCount: distFiles.length,
  localPathHits,
  rawArtifactLeaks,
  promoLinksFound,
  promoBadRel,
  nonPromoAffiliateLeaks,
  status: errors.length === 0 ? 'PASS' : 'FAIL',
  errors,
};

fs.writeFileSync(path.join(reportsDir, 'PRIVACY-AUDIT.json'), JSON.stringify(privReport, null, 2), 'utf-8');
fs.writeFileSync(path.join(reportsDir, 'COMMERCIAL-LINK-AUDIT.json'), JSON.stringify({
  generatedAt: '2026-12-30',
  promoEnabled,
  authorizedCount: Object.keys(commMap).length,
  nonPromoLeaks: nonPromoAffiliateLeaks,
  badRelCount: promoBadRel,
  promoLinksRenderedInDist: promoLinksFound,
}, null, 2), 'utf-8');

console.log(JSON.stringify(privReport, null, 2));
if (errors.length > 0) process.exit(1);
