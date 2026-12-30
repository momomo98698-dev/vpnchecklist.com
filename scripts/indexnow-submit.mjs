import fs from 'node:fs';
import path from 'node:path';

/**
 * Safe IndexNow submission helper — defaults strictly to --dry-run!
 * NEVER sends any external HTTP request unless explicitly invoked with --submit,
 * INDEXNOW_KEY set, AND explicit user authorization.
 */
const args = process.argv.slice(2);
const isSubmit = args.includes('--submit');
const key = process.env.INDEXNOW_KEY || '';
const host = 'vpnchecklist.com';
const sitemapPath = path.resolve(process.cwd(), 'dist', 'sitemap.xml');

if (!fs.existsSync(sitemapPath)) {
  console.error('dist/sitemap.xml not found. Run npm run build:production first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf-8');
const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);

if (!isSubmit || !key) {
  console.log(JSON.stringify({
    mode: 'dry-run',
    networkSent: false,
    host,
    urlsDetected: urls.length,
    sampleUrls: urls.slice(0, 5),
    note: !isSubmit
      ? '安全默认模式（--dry-run）。未获明确部署与提交授权前禁止传 --submit。'
      : '缺少环境变量 INDEXNOW_KEY，已拒绝提交。',
  }, null, 2));
  process.exit(0);
}

// Explicit authorized submission path (never called automatically)
const payload = {
  host,
  key,
  keyLocation: `https://${host}/${key}.txt`,
  urlList: urls,
};
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});
console.log(JSON.stringify({ mode: 'submit', status: res.status, urlsSent: urls.length }));
if (!res.ok) process.exit(1);
