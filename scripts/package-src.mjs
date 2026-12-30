import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Lightweight clean source-only ZIP packager:
 * 1. Deletes all stale ZIPs in private-release/ first (keeps single latest archive).
 * 2. Excludes node_modules/, dist/, .astro/, .git/, private-release/, screenshots/,
 *    test-results/, playwright-report/, .DS_Store, *.log, *.zip, .env*,
 *    and private raw sqlite/commercial-links credentials.
 */
const root = process.cwd();
const outDir = path.join(root, 'private-release');
fs.mkdirSync(outDir, { recursive: true });

// Remove stale archives first
for (const ent of fs.readdirSync(outDir)) {
  if (ent.endsWith('.zip')) {
    fs.unlinkSync(path.join(outDir, ent));
    console.log('[package:src] Removed stale archive:', ent);
  }
}

const zipName = `vpnchecklist-com-20261230-src.zip`;
const zipPath = path.join(outDir, zipName);

const excludes = [
  'node_modules/*',
  '*/node_modules/*',
  'dist/*',
  '.astro/*',
  '.git/*',
  'private-release/*',
  'screenshots/*',
  'test-results/*',
  'playwright-report/*',
  'private/*',
  '*.DS_Store',
  '*.log',
  '*.zip',
  '.env',
  '.env.*',
];

const args = ['-r', zipPath, '.'];
for (const ex of excludes) args.push('-x', ex);

const res = spawnSync('zip', args, { stdio: 'inherit', cwd: root });
if (res.status !== 0) process.exit(res.status ?? 1);

const sz = fs.statSync(zipPath).size;
console.log(`[package:src] Created ${zipPath} (${(sz / 1024 / 1024).toFixed(2)} MB)`);
