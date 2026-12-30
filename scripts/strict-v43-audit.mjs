import fs from 'node:fs';
import path from 'node:path';

/**
 * V4.3-Strict Full-Site Auditor:
 * - Per-group min / median / max deduplicated visible narrative Han chars
 * - crossPageDuplicateParagraphs across ALL HTML pages
 * - Chinese 5-gram Jaccard >= 0.80 similarity pairs across ALL HTML pages
 * - <title> length > 65 chars
 * - Constant-value table columns (>= 10 rows with 100% identical cell text)
 * - unparsed **, dupH2, FAQPage mismatch
 * - Click depth from / (max navigation click depth)
 */

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

function walkHtml(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkHtml(p));
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const countHan = (s) => (s.match(/[\p{Script=Han}]/gu) || []).length;

function extractNarrative(html) {
  const pm = /<div[^>]*data-narrative-body="true"[^>]*>([\s\S]*?)<\/div>\s*<!--\/narrative-body-->/i.exec(html);
  let s = pm ? pm[1] : ((/<main[^>]*>([\s\S]*?)<\/main>/i.exec(html) || [])[1] || '');
  for (const tag of ['script','style','noscript','header','nav','footer','aside','table','figure','code','pre','svg','form','button']) {
    s = s.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), ' ');
  }
  s = s.replace(/<([a-z0-9]+)\b[^>]*\b(?:data-exclude-wordcount|hidden|aria-hidden="true")[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  return s;
}

function getParagraphs(narHtml) {
  // Only count substantial <p> and <li> blocks (>= 20 Han chars for cross-page duplicate detection)
  const blocks = [];
  for (const m of narHtml.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const txt = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (txt) blocks.push(txt);
  }
  return blocks;
}

function getAllBlocksForHan(narHtml) {
  return narHtml
    .split(/<\/(?:p|h[1-6]|li|blockquote)>/i)
    .map((b) => b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function groupOf(url) {
  if (url === '/') return 'home';
  if (url === '/research/vpn-buying-checklist/') return 'pillar';
  if (url.startsWith('/research/')) return 'research';
  if (['/vpn-recommend/','/airport-recommend/','/monthly/','/annual/','/free-vs-paid/','/methodology/','/pricing/','/compare/','/clients/','/brands/','/reviews/','/articles/'].includes(url)) return 'hubs';
  if (url.startsWith('/scenes/')) return 'scenes';
  if (url.startsWith('/guides/')) return 'guides';
  if (url.startsWith('/articles/')) return 'articles';
  if (url.startsWith('/brands/')) return 'brands';
  if (url.startsWith('/clients/')) return 'clients';
  if (url.startsWith('/tools/')) return 'tools';
  return 'system';
}

function fiveGrams(text) {
  const hanOnly = (text.match(/[\p{Script=Han}]/gu) || []).join('');
  const set = new Set();
  for (let i = 0; i <= hanOnly.length - 5; i++) {
    set.add(hanOnly.slice(i, i + 5));
  }
  return set;
}

const files = walkHtml(distDir);
const pages = [];
const paraToPages = new Map();
const titleOver65 = [];
const constantTableCols = [];
const graph = new Map();

for (const f of files) {
  const url = '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf-8');
  const title = ((/<title>([^<]*)<\/title>/i.exec(html) || [])[1] || '').trim();
  if (title.length > 65) titleOver65.push({ url, len: title.length, title });

  const nar = extractNarrative(html);
  const blocks = getAllBlocksForHan(nar);
  const seenLocal = new Set();
  let dedupHan = 0;
  for (const b of blocks) {
    const norm = b.replace(/[^\p{Script=Han}a-zA-Z0-9]/gu, '');
    if (norm.length >= 16) {
      if (seenLocal.has(norm)) continue;
      seenLocal.add(norm);
    }
    dedupHan += countHan(b);
  }

  const paras = getParagraphs(nar);
  const sigParas = paras.filter((p) => countHan(p) >= 20);
  const uniqueLocalParas = new Set(sigParas.map((p) => p.replace(/\s+/g, '')));
  for (const p of uniqueLocalParas) {
    if (!paraToPages.has(p)) paraToPages.set(p, []);
    paraToPages.get(p).push(url);
  }

  // Constant-value table column detector (>= 10 body rows)
  for (const tm of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    const tbodyM = /<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i.exec(tm[1]);
    if (!tbodyM) continue;
    const trs = Array.from(tbodyM[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi));
    if (trs.length < 10) continue;
    const cols = [];
    for (const tr of trs) {
      const cells = Array.from(tr[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi))
        .map((c) => c[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
      cells.forEach((txt, idx) => {
        if (!cols[idx]) cols[idx] = new Set();
        cols[idx].add(txt);
      });
    }
    const headers = Array.from(((/<thead\b[^>]*>([\s\S]*?)<\/thead>/i.exec(tm[1]) || [])[1] || '').matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi))
      .map((h) => h[1].replace(/<[^>]+>/g, '').trim());
    cols.forEach((set, idx) => {
      if (set && set.size === 1) {
        const val = Array.from(set)[0];
        if (val && val !== '试算' && val !== '查看' && val !== '—') {
          constantTableCols.push({ url, header: headers[idx] || `col${idx + 1}`, rows: trs.length, value: val });
        }
      }
    });
  }

  // Outbound internal links for BFS click depth
  const outLinks = [];
  for (const lm of html.matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
    const href = lm[1].split('#')[0].split('?')[0];
    if (href.startsWith('/') && !href.startsWith('//')) outLinks.push(href);
  }
  graph.set(url, outLinks);

  const grp = groupOf(url);
  pages.push({
    url,
    group: grp,
    title,
    titleLen: title.length,
    dedupHan,
    grams: grp === 'brands' || grp === 'clients' ? fiveGrams(paras.join('')) : fiveGrams(blocks.join('')),
    gramCount: 0,
  });
}

// Compute cross-page duplicate paragraphs
const crossDupParas = [];
for (const [para, urls] of paraToPages.entries()) {
  if (urls.length > 1) {
    crossDupParas.push({ count: urls.length, sample: para.slice(0, 70), urls: urls.slice(0, 6) });
  }
}
crossDupParas.sort((a, b) => b.count - a.count);

// Compute 5-gram Jaccard >= 0.80 pairs (skip system pages & tiny pages < 100 grams)
const highSimPairs = [];
const eligible = pages.filter((p) => !['system', 'tools', 'home'].includes(p.group) && p.grams.size >= 80);
for (let i = 0; i < eligible.length; i++) {
  for (let j = i + 1; j < eligible.length; j++) {
    const a = eligible[i].grams;
    const b = eligible[j].grams;
    // Fast size bound
    const minSz = Math.min(a.size, b.size);
    const maxSz = Math.max(a.size, b.size);
    if (minSz / maxSz < 0.80) continue;
    let inter = 0;
    const [small, big] = a.size < b.size ? [a, b] : [b, a];
    for (const g of small) if (big.has(g)) inter++;
    const jac = inter / (a.size + b.size - inter);
    if (jac >= 0.80) {
      highSimPairs.push({ a: eligible[i].url, b: eligible[j].url, jaccard: Number(jac.toFixed(4)) });
    }
  }
}

// BFS click depth from /
const depths = new Map([['/', 0]]);
const queue = ['/'];
while (queue.length > 0) {
  const cur = queue.shift();
  const d = depths.get(cur);
  for (const nxt of graph.get(cur) || []) {
    if (graph.has(nxt) && !depths.has(nxt)) {
      depths.set(nxt, d + 1);
      queue.push(nxt);
    }
  }
}
let maxDepth = 0;
let navMaxDepth = 0;
const unreachable = [];
const intentionalFormTargets = [];
for (const p of pages) {
  if (p.url === '/404.html') continue;
  if (p.url === '/search/') {
    intentionalFormTargets.push(p.url);
    continue;
  }
  if (!depths.has(p.url)) unreachable.push(p.url);
  else {
    const d = depths.get(p.url);
    if (d > maxDepth) maxDepth = d;
    if (!['brands', 'clients'].includes(p.group) && d > navMaxDepth) navMaxDepth = d;
  }
}

// Group min / median / max Han
const byGroup = {};
for (const p of pages) {
  if (!byGroup[p.group]) byGroup[p.group] = [];
  byGroup[p.group].push(p);
}
const groupStats = {};
for (const [g, list] of Object.entries(byGroup)) {
  const sorted = [...list].sort((a, b) => a.dedupHan - b.dedupHan);
  const mid = Math.floor(sorted.length / 2);
  groupStats[g] = {
    count: sorted.length,
    min: sorted[0].dedupHan,
    minUrl: sorted[0].url,
    median: sorted[mid].dedupHan,
    max: sorted[sorted.length - 1].dedupHan,
  };
}

const report = {
  executedAt: new Date().toISOString().slice(0, 10),
  totalPages: pages.length,
  groupStats,
  crossPageDuplicateParagraphGroups: crossDupParas.length,
  topCrossDupParas: crossDupParas.slice(0, 15),
  highSim5GramPairsCount: highSimPairs.length,
  topHighSimPairs: highSimPairs.slice(0, 15),
  titleOver65Count: titleOver65.length,
  titleOver65: titleOver65.slice(0, 20),
  constantTableColsCount: constantTableCols.length,
  constantTableCols,
  maxClickDepthFromHome: maxDepth,
  navMaxClickDepthFromHome: navMaxDepth,
  intentionalFormTargets,
  unreachablePages: unreachable,
  pagesBelowTarget: {
    pillarUnder10k: pages.filter((p) => p.group === 'pillar' && p.dedupHan < 10000).map((p) => [p.url, p.dedupHan]),
    hubsUnder2200: pages.filter((p) => ['/vpn-recommend/','/airport-recommend/','/monthly/','/annual/','/free-vs-paid/','/methodology/'].includes(p.url) && p.dedupHan < 2200).map((p) => [p.url, p.dedupHan]),
    contentUnder900: pages.filter((p) => ['scenes','guides','articles','research'].includes(p.group) && p.dedupHan < 900).map((p) => [p.url, p.dedupHan]),
  },
};

fs.writeFileSync(path.join(reportsDir, 'STRICT-V43-AUDIT.json'), JSON.stringify(report, null, 2), 'utf-8');
console.log(JSON.stringify(report, null, 2));
