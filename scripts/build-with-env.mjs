import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'production';
const isPreview = mode === 'preview';
const env = {
  ...process.env,
  INDEXABLE: isPreview ? 'false' : (process.env.INDEXABLE ?? 'true'),
  PROMO_ENABLED: process.env.PROMO_ENABLED ?? 'true',
};

console.log(`[build] mode=${mode} INDEXABLE=${env.INDEXABLE} PROMO_ENABLED=${env.PROMO_ENABLED}`);

const res = spawnSync('npx', ['astro', 'build'], {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
});

if (res.status !== 0) {
  process.exit(res.status ?? 1);
}

// Inject preview noindex header into dist/_headers ONLY for preview builds
const headersPath = path.resolve(process.cwd(), 'dist', '_headers');
if (isPreview && fs.existsSync(headersPath)) {
  const cur = fs.readFileSync(headersPath, 'utf-8');
  if (!cur.includes('X-Robots-Tag: noindex')) {
    fs.writeFileSync(headersPath, cur.replace('/*\n', '/*\n  X-Robots-Tag: noindex, nofollow\n'), 'utf-8');
  }
}

// Run Pagefind automatically if build succeeded
const pf = spawnSync('node', ['scripts/run-pagefind.mjs'], {
  stdio: 'inherit',
  env,
});
process.exit(pf.status ?? 0);
