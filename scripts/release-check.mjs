import { spawnSync } from 'node:child_process';

const steps = [
  ['validate-data', 'node', ['scripts/validate-data.mjs']],
  ['unit-tests', 'npx', ['vitest', 'run']],
  ['keywords-audit', 'node', ['scripts/keywords-engine.mjs', 'audit']],
  ['content-audit', 'node', ['scripts/audit-content.mjs', 'audit']],
  ['links-audit', 'node', ['scripts/audit-links.mjs', 'audit']],
  ['seo-audit', 'node', ['scripts/audit-seo.mjs']],
  ['privacy-audit', 'node', ['scripts/audit-privacy.mjs']],
];

let failed = false;
for (const [name, cmd, args] of steps) {
  console.log(`\n=== RELEASE GATE: ${name} ===`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) {
    console.error(`GATE FAILED: ${name}`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log('\nALL RELEASE CHECKS PASSED.');
