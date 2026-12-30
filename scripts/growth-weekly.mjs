import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Manual offline weekly maintenance & growth report generator.
 * ZERO network calls, ZERO scheduled timers/cron enabled.
 */
const root = process.cwd();
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf-8', shell: process.platform === 'win32' });
  return { ok: r.status === 0, code: r.status };
};

const dataOk = run('node', ['scripts/validate-data.mjs']);
const kwOk = run('node', ['scripts/keywords-engine.mjs', 'audit']);
const resOk = run('node', ['scripts/recalculate-research.mjs']);

const report = {
  generatedAt: new Date().toISOString().slice(0, 10),
  mode: 'manual_offline_only',
  networkCallsMade: 0,
  cronScheduled: false,
  checks: {
    dataValidate: dataOk.ok ? 'PASS' : 'FAIL',
    keywordAudit: kwOk.ok ? 'PASS' : 'FAIL',
    researchRecalc: resOk.ok ? 'PASS' : 'FAIL',
  },
  nextManualActions: [
    '按季度复核 Apple、Google Play、Proton VPN 与 EFF 官方条款页是否变更。',
    '获授权接入 GSC / Bing Webmaster 导出 CSV 后再更新真实曝光与点击指标。',
    '在获得授权多设备测试环境前保持研究三（multi-device-study）为 BLOCKED。',
  ],
};

fs.writeFileSync(path.join(reportsDir, 'SEARCH-GROWTH-REPORT.json'), JSON.stringify(report, null, 2), 'utf-8');
console.log(JSON.stringify(report, null, 2));
