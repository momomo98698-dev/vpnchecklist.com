import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  console.error('dist/ does not exist. Run build first.');
  process.exit(1);
}

// Restrict Pagefind indexing to public narrative content inside <main>, excluding nav noise, /search/, /404.html, and personal/promo widgets
const res = spawnSync(
  'npx',
  [
    'pagefind',
    '--site', 'dist',
    '--root-selector', 'main',
    '--exclude-selectors', '[data-exclude-wordcount],.promo-card-white,.notes-panel,.breadcrumb,.no-print',
    '--glob', '**/*.html',
  ],
  { stdio: 'inherit', shell: process.platform === 'win32' }
);

if (res.status !== 0) {
  process.exit(res.status ?? 1);
}

// Check generated index size and remove any accidental search/404 entries via audit later
const pfDir = path.join(distDir, 'pagefind');
console.log('[search:index] Pagefind generated:', fs.existsSync(pfDir));
