import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'audit';
const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found.');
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

const files = walkHtml(distDir);
const validRoutes = new Set(files.map((f) => '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '')));
// Also allow static assets in dist/
const assetExists = (p) => fs.existsSync(path.join(distDir, p.replace(/^\//, '')));

const edges = [];
const inboundCount = new Map();
for (const r of validRoutes) inboundCount.set(r, 0);
const broken = [];
const externalMissingRel = [];

for (const f of files) {
  const fromUrl = '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf-8');
  for (const m of html.matchAll(/<a\b([^>]*?)href="([^"]+)"([^>]*)>/gi)) {
    const attrs = `${m[1]} ${m[3]}`;
    const rawHref = m[2].trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) continue;
    if (/^https?:\/\//i.test(rawHref)) {
      if (/target="_blank"/i.test(attrs) && !/rel="[^"]*noopener/i.test(attrs)) {
        externalMissingRel.push({ fromUrl, href: rawHref });
      }
      continue;
    }
    const cleanPath = rawHref.split('#')[0].split('?')[0];
    if (!cleanPath) continue;
    const normalized = cleanPath.startsWith('/') ? cleanPath : path.posix.resolve(path.posix.dirname(fromUrl), cleanPath);
    const exists = validRoutes.has(normalized) || validRoutes.has(normalized + '/') || assetExists(normalized);
    if (!exists) {
      broken.push({ fromUrl, href: rawHref });
    } else {
      const target = validRoutes.has(normalized) ? normalized : (validRoutes.has(normalized + '/') ? normalized + '/' : normalized);
      if (inboundCount.has(target) && target !== fromUrl) {
        inboundCount.set(target, inboundCount.get(target) + 1);
      }
      edges.push({ from: fromUrl, to: target });
    }
  }
}

const orphans = Array.from(inboundCount.entries())
  .filter(([url, cnt]) => cnt === 0 && url !== '/' && url !== '/404.html')
  .map(([url]) => url);

if (mode === 'graph') {
  fs.writeFileSync(path.join(reportsDir, 'INTERNAL-LINK-GRAPH.json'), JSON.stringify({
    generatedAt: '2026-12-30',
    totalNodes: validRoutes.size,
    totalEdges: edges.length,
    brokenCount: broken.length,
    orphanCount: orphans.length,
    orphans,
    sampleEdges: edges.slice(0, 120),
  }, null, 2), 'utf-8');
  console.log(`[links:graph] nodes=${validRoutes.size} edges=${edges.length} orphans=${orphans.length}`);
} else if (mode === 'recommend') {
  console.log(JSON.stringify({ mode: 'recommend', orphansNeedingLinks: orphans }, null, 2));
} else {
  const pass = broken.length === 0 && orphans.length === 0 && externalMissingRel.length === 0;
  console.log(JSON.stringify({
    status: pass ? 'PASS' : 'FAIL',
    nodes: validRoutes.size,
    edges: edges.length,
    broken,
    orphans,
    externalMissingRel,
  }, null, 2));
  if (!pass) process.exit(1);
}
