import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pubDir = path.join(root, 'src/data/public');
const brands = JSON.parse(fs.readFileSync(path.join(pubDir, 'brands.json'), 'utf-8'));
const plans = JSON.parse(fs.readFileSync(path.join(pubDir, 'plans.json'), 'utf-8'));
const offers = JSON.parse(fs.readFileSync(path.join(pubDir, 'offers.json'), 'utf-8'));
const conflicts = JSON.parse(fs.readFileSync(path.join(pubDir, 'conflicts.json'), 'utf-8'));
const comparable = JSON.parse(fs.readFileSync(path.join(pubDir, 'comparable-groups.json'), 'utf-8'));

const errors = [];
const assert = (cond, msg) => { if (!cond) errors.push(msg); };

assert(brands.length === 79, `Expected 79 brands, got ${brands.length}`);
assert(brands.filter((b) => b.isPromotionalGroup).length === 34, 'Expected 34 promo brands');
assert(brands.filter((b) => b.nonPromotional).length === 45, 'Expected 45 non-promo brands');
assert(plans.length === 560, `Expected 560 plans, got ${plans.length}`);
assert(offers.length === 716, `Expected 716 offers, got ${offers.length}`);
assert(conflicts.length === 14, `Expected 14 dual-value conflicts, got ${conflicts.length}`);
assert(comparable.length === 64, `Expected 64 comparable groups, got ${comparable.length}`);

// Ensure JC-001 guangsuyun has 7 plan rows
const gsyPlans = plans.filter((p) => p.brandId === 'JC-001');
assert(gsyPlans.length === 7, `Expected 7 plans for JC-001, got ${gsyPlans.length}`);

// Ensure ZERO raw affiliate URLs leaked into src/data/public
const commPath = path.join(root, 'private/database/commercial-links.json');
if (fs.existsSync(commPath)) {
  const comm = JSON.parse(fs.readFileSync(commPath, 'utf-8'));
  const pubConcat = ['brands.json', 'plans.json', 'offers.json', 'conflicts.json']
    .map((f) => fs.readFileSync(path.join(pubDir, f), 'utf-8'))
    .join('\n');
  for (const [bid, rec] of Object.entries(comm)) {
    assert(Number(bid.split('-')[1]) <= 34, `Non-promo brand ${bid} in commercial-links.json!`);
    if (pubConcat.includes(rec.affiliateUrl)) {
      errors.push(`SECURITY LEAK: Affiliate URL for ${bid} found in src/data/public/`);
    }
  }
}

// Verify non-monthly-eligible annual offer does NOT get flagged singleMonthPurchasable
const badMonthly = offers.filter((o) => o.paymentPeriod === 'year' && o.isSingleMonthPurchasable);
assert(badMonthly.length === 0, `Found ${badMonthly.length} annual offers falsely flagged as monthly purchasable`);

if (errors.length > 0) {
  console.error('DATA VALIDATION FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

console.log(JSON.stringify({
  status: 'PASS',
  brands: brands.length,
  promoBrands: 34,
  nonPromoBrands: 45,
  plans: plans.length,
  offers: offers.length,
  conflicts: conflicts.length,
  comparableGroups: comparable.length,
  publicAffiliateLeaks: 0,
}, null, 2));
