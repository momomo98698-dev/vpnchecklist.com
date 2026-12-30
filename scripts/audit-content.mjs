import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'audit';
const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found. Run build first.');
  process.exit(1);
}

function walkHtml(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkHtml(p));
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function countHan(str) {
  const m = str.match(/[\p{Script=Han}]/gu);
  return m ? m.length : 0;
}

function extractNarrative(html) {
  const pillarMatch = /<div[^>]*data-narrative-body="true"[^>]*>([\s\S]*?)<\/div>\s*<!--\/narrative-body-->/i.exec(html);
  let s = pillarMatch ? pillarMatch[1] : ((/<main[^>]*>([\s\S]*?)<\/main>/i.exec(html) || [])[1] || '');
  for (const tag of ['script','style','noscript','header','nav','footer','aside','table','figure','code','pre','svg','form','button']) {
    s = s.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), ' ');
  }
  s = s.replace(/<([a-z0-9]+)\b[^>]*\b(?:data-exclude-wordcount|hidden|aria-hidden="true")[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  return s;
}

function measureHtml(html) {
  const nar = extractNarrative(html);
  const blocks = nar
    .split(/<\/(?:p|h[1-6]|li|blockquote)>/i)
    .map((b) => b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  let rawHan = 0;
  let dedupHan = 0;
  const seen = new Set();
  for (const b of blocks) {
    const h = countHan(b);
    rawHan += h;
    const norm = b.replace(/[^\p{Script=Han}a-zA-Z0-9]/gu, '');
    if (norm.length >= 16) {
      if (seen.has(norm)) continue;
      seen.add(norm);
    }
    dedupHan += h;
  }
  // Check raw unparsed ** in main narrative text (strip code/pre/script/style)
  const visibleText = nar.replace(/<[^>]+>/g, ' ');
  const unparsedBold = (visibleText.match(/\*\*[^*\n]{1,40}\*\*/g) || []).length;
  // Duplicate H2 check inside main
  const mainHtml = (/<main[^>]*>([\s\S]*?)<\/main>/i.exec(html) || [])[1] || html;
  const h2s = Array.from(mainHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)).map((m) => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean);
  const h2Set = new Set();
  const dupH2 = [];
  for (const h of h2s) {
    if (h2Set.has(h)) dupH2.push(h);
    h2Set.add(h);
  }
  const fp = crypto.createHash('sha256').update(visibleText.replace(/\s+/g, '')).digest('hex').slice(0, 16);
  return { rawHan, dedupHan, unparsedBold, dupH2, fingerprint: fp };
}

const files = walkHtml(distDir);
const rows = [];
const errors = [];
let pillarHan = 0;

for (const f of files) {
  const rel = '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf-8');
  const m = measureHtml(html);
  rows.push({ url: rel, ...m });
  if (rel === '/research/vpn-buying-checklist/') {
    pillarHan = m.dedupHan;
    if (m.dedupHan < 10000) {
      errors.push(`PILLAR UNDER 10,000 HAN: ${rel} has ${m.dedupHan} deduplicated Han chars (required >= 10000)`);
    }
  }
  if (m.unparsedBold > 0) errors.push(`UNPARSED ** in ${rel}: ${m.unparsedBold}`);
  if (m.dupH2.length > 0) errors.push(`DUPLICATE H2 in ${rel}: ${m.dupH2.join(', ')}`);
}

fs.writeFileSync(path.join(reportsDir, 'PILLAR-MANIFEST.json'), JSON.stringify({
  url: '/research/vpn-buying-checklist/',
  requiredMinHan: 10000,
  actualDeduplicatedHan: pillarHan,
  status: pillarHan >= 10000 ? 'PASS' : 'FAIL',
  countingRule: 'Unicode Han only, excluding templates/nav/header/footer/aside/TOC/table/code/pre/FAQ/duplicate paragraphs',
}, null, 2), 'utf-8');

fs.writeFileSync(path.join(reportsDir, 'CONTENT-FINGERPRINTS.json'), JSON.stringify({
  generatedAt: '2026-12-30',
  pageCount: rows.length,
  crossSiteCheck: 'NOT_RUN_no_sibling_site_body',
  fingerprints: rows.map((r) => ({ url: r.url, sha256Prefix: r.fingerprint, dedupHan: r.dedupHan })),
}, null, 2), 'utf-8');

fs.writeFileSync(path.join(reportsDir, 'CONTENT-QUALITY-REPORT.json'), JSON.stringify({
  generatedAt: '2026-12-30',
  pageCount: rows.length,
  pillarDeduplicatedHan: pillarHan,
  unparsedBoldTotal: rows.reduce((s, r) => s + r.unparsedBold, 0),
  duplicateH2Pages: rows.filter((r) => r.dupH2.length > 0).length,
  status: errors.length === 0 ? 'PASS' : 'FAIL',
  errors,
}, null, 2), 'utf-8');

if (mode === 'count') {
  const highlights = rows.filter((r) => !r.url.startsWith('/brands/') || r.url === '/brands/' || r.url === '/brands/guangsuyun/');
  for (const r of highlights.sort((a, b) => b.dedupHan - a.dedupHan)) {
    console.log(`${String(r.dedupHan).padStart(6)} Han  ${r.url}`);
  }
} else {
  console.log(JSON.stringify({
    status: errors.length === 0 ? 'PASS' : 'FAIL',
    htmlPages: rows.length,
    pillarDeduplicatedHan: pillarHan,
    errors,
  }, null, 2));
  if (errors.length > 0) process.exit(1);
}
