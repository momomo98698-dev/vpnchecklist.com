import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const brands = JSON.parse(fs.readFileSync(path.join(root, 'src/data/public/brands.json'), 'utf-8'));
const plans = JSON.parse(fs.readFileSync(path.join(root, 'src/data/public/plans.json'), 'utf-8'));

const totalDenom = brands.length * 9;
let verifiable = 0;
let conflict = 0;
let unknown = 0;
for (const b of brands) {
  verifiable += b.evidenceCoverage.verifiableCount;
  conflict += b.evidenceCoverage.conflictCount;
  unknown += b.evidenceCoverage.unknownCount;
}

const out = {
  recalculatedAt: new Date().toISOString().slice(0, 10),
  study1_transparency: {
    sampleSize: brands.length,
    denominator: totalDenom,
    verifiable,
    conflict,
    unknown,
    coverageRatio: Number((verifiable / totalDenom).toFixed(4)),
    dualValueRate: Number((plans.filter((p) => p.isDualValueConflict).length / plans.length).toFixed(4)),
  },
  study2_trialAndRefund: {
    status: 'completed_public_taxonomy',
    mechanisms: ['free_tier', 'time_limited_trial', 'money_back_guarantee', 'intro_offer'],
    officialSourcesCheckedOn: '2026-12-30',
  },
  study3_multiDevice: {
    status: 'BLOCKED',
    reason: '缺少获授权的多设备真实测试网络环境，禁止使用个人笔记或合成数据冒充实测。',
    sampleCount: 0,
    successRate: null,
  },
};

fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports/RESEARCH-RECALC.json'), JSON.stringify(out, null, 2), 'utf-8');
console.log(JSON.stringify(out, null, 2));
