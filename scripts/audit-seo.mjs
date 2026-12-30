import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found.');
  process.exit(1);
}

const indexable = process.env.INDEXABLE !== 'false';

function walkHtml(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkHtml(p));
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const files = walkHtml(distDir);
const titles = new Map();
const descs = new Map();
const errors = [];
let faqChecked = 0;
let faqMismatches = 0;
let imgsWithoutDims = 0;

for (const f of files) {
  const rel = '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf-8');

  const tm = /<title>([^<]+)<\/title>/i.exec(html);
  const title = tm ? tm[1].trim() : '';
  if (!title) errors.push(`Missing <title> on ${rel}`);
  if (titles.has(title) && rel !== '/404.html') errors.push(`Duplicate <title> "${title}" on ${rel} & ${titles.get(title)}`);
  else titles.set(title, rel);

  const dm = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html);
  const desc = dm ? dm[1].trim() : '';
  if (!desc) errors.push(`Missing description on ${rel}`);
  if (descs.has(desc) && rel !== '/404.html') errors.push(`Duplicate description on ${rel} & ${descs.get(desc)}`);
  else descs.set(desc, rel);

  const h1Matches = html.match(/<h1\b[^>]*>/gi) || [];
  if (h1Matches.length !== 1) errors.push(`Expected exactly 1 <h1> on ${rel}, got ${h1Matches.length}`);

  const rm = /<meta\s+name="robots"\s+content="([^"]+)"/i.exec(html);
  const robots = rm ? rm[1].toLowerCase() : '';
  if (rel === '/404.html' || rel === '/search/') {
    if (!robots.includes('noindex')) errors.push(`Expected noindex on ${rel}, got "${robots}"`);
  } else if (indexable) {
    if (!robots.includes('index') || robots.includes('noindex')) errors.push(`Expected index on ${rel}, got "${robots}"`);
  } else {
    if (!robots.includes('noindex')) errors.push(`Expected noindex in preview mode on ${rel}, got "${robots}"`);
  }

  const cm = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html);
  if (!cm || !cm[1].startsWith('https://vpnchecklist.com/')) {
    errors.push(`Invalid canonical on ${rel}: ${cm ? cm[1] : 'MISSING'}`);
  }

  // Check explicit width & height on all <img>
  for (const im of html.matchAll(/<img\b([^>]+)>/gi)) {
    const attrs = im[1];
    if (!/\bwidth="/i.test(attrs) || !/\bheight="/i.test(attrs)) {
      imgsWithoutDims += 1;
      errors.push(`<img> missing explicit width/height on ${rel}`);
    }
  }

  // Check FAQPage JSON-LD verbatim match against visible <h3 data-faq-question="true">
  const faqVisible = Array.from(html.matchAll(/<h3[^>]*data-faq-question="true"[^>]*>([\s\S]*?)<\/h3>/gi))
    .map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  for (const sm of html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const obj = JSON.parse(sm[1]);
      if (obj['@type'] === 'FAQPage' && Array.isArray(obj.mainEntity)) {
        faqChecked += obj.mainEntity.length;
        const ldQuestions = obj.mainEntity.map((q) => String(q.name || '').trim());
        if (ldQuestions.length !== faqVisible.length || ldQuestions.some((q, i) => q !== faqVisible[i])) {
          faqMismatches += 1;
          errors.push(`FAQPage JSON-LD mismatch on ${rel}`);
        }
      }
    } catch {
      errors.push(`Invalid JSON-LD on ${rel}`);
    }
  }
}

// Check robots.txt & sitemap.xml
const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath)) errors.push('Missing dist/robots.txt');
const sitemapPath = path.join(distDir, 'sitemap.xml');
let sitemapUrls = 0;
if (!fs.existsSync(sitemapPath)) {
  errors.push('Missing dist/sitemap.xml');
} else {
  const sm = fs.readFileSync(sitemapPath, 'utf-8');
  if (sm.includes('/search/') || sm.includes('/404.html')) {
    errors.push('sitemap.xml must exclude /search/ and /404.html');
  }
  sitemapUrls = (sm.match(/<url>/g) || []).length;
  if (indexable && sitemapUrls < 100) {
    errors.push(`Expected >=100 sitemap URLs in production mode, got ${sitemapUrls}`);
  }
}

const report = {
  generatedAt: '2026-12-30',
  indexable,
  htmlPages: files.length,
  sitemapUrls,
  faqChecked,
  faqMismatches,
  imgsWithoutDims,
  status: errors.length === 0 ? 'PASS' : 'FAIL',
  errors,
};
fs.writeFileSync(path.join(reportsDir, 'SEO-AUDIT.json'), JSON.stringify(report, null, 2), 'utf-8');
console.log(JSON.stringify(report, null, 2));
if (errors.length > 0) process.exit(1);
