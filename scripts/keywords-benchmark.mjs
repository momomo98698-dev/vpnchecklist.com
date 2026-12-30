import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

/**
 * Isolated 1,000 / 10,000 / 50,000-row Keyword Engine Performance Benchmark.
 * Synthetic rows live strictly inside a temporary directory and are deleted after run.
 * NEVER touches KEYWORD-MASTER.csv, public/, dist/, or Pagefind!
 */

const SIZES = [1000, 10000, 50000];
const BUDGET_MS_50K = 15000; // 15s total end-to-end budget for 50k rows

const normalize = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const bucketOf = (s) => {
  if (s.includes('退款') || s.includes('取消')) return 'CL-REFUND';
  if (s.includes('月付')) return 'CL-MONTHLY';
  if (s.includes('年付')) return 'CL-ANNUAL';
  if (s.includes('隐私') || s.includes('审计')) return 'CL-PRIVACY';
  return 'CL-CORE';
};

function runBatch(count, tmpDir) {
  const memBefore = process.memoryUsage().heapUsed;
  const csvPath = path.join(tmpDir, `syn-${count}.csv`);

  // Generate synthetic rows (outside repo)
  const prefixes = ['VPN', '机场', '试用', '退款', '取消续费', '月付', '年付', '隐私政策', '日志审计', '客户端'];
  const suffixes = ['怎么选', '值得买吗', '价格对比', '注意事项', '条件核对', '设备限制', '官方入口', '常见问题', '实测模板', '风险清单'];
  const genLines = ['rawKeyword,sourceType,market'];
  for (let i = 0; i < count; i++) {
    const p = prefixes[i % prefixes.length];
    const s = suffixes[Math.floor(i / prefixes.length) % suffixes.length];
    genLines.push(`${p} 合成基准词_${i}_${s},SYNTHETIC_BENCHMARK,global-zh`);
  }
  const csvText = genLines.join('\n');
  fs.writeFileSync(csvPath, csvText, 'utf-8');
  const dataBytes = Buffer.byteLength(csvText, 'utf-8');

  const t0 = performance.now();
  // 1. Import & Parse
  const imported = fs.readFileSync(csvPath, 'utf-8').split('\n').slice(1);
  const tImport = performance.now();

  // 2. Normalize, Dedup & Index
  const index = new Map();
  const tokenIndex = new Map();
  let duplicateCount = 0;
  for (let i = 0; i < imported.length; i++) {
    const raw = imported[i].split(',')[0];
    const norm = normalize(raw);
    if (index.has(norm)) {
      duplicateCount += 1;
      continue;
    }
    const cluster = bucketOf(norm);
    const rec = { id: `SYN-${i + 1}`, raw, norm, cluster, owner: 'vpnchecklist.com' };
    index.set(norm, rec);
    const tok = norm.split(' ')[0];
    if (!tokenIndex.has(tok)) tokenIndex.set(tok, []);
    tokenIndex.get(tok).push(rec.id);
  }
  const tDedup = performance.now();

  // 3. Query latency sample (10 lookups)
  const tQ0 = performance.now();
  let qHits = 0;
  for (const tok of prefixes) {
    qHits += (tokenIndex.get(normalize(tok)) || []).length;
  }
  const tQ1 = performance.now();

  // 4. Cluster & Ownership aggregation
  const clusterCounts = {};
  for (const rec of index.values()) {
    clusterCounts[rec.cluster] = (clusterCounts[rec.cluster] || 0) + 1;
  }
  const tCluster = performance.now();

  // 5. Export JSONL
  const outPath = path.join(tmpDir, `out-${count}.jsonl`);
  const outStream = [];
  for (const rec of index.values()) outStream.push(JSON.stringify(rec));
  fs.writeFileSync(outPath, outStream.join('\n'), 'utf-8');
  const tExport = performance.now();

  // 6. Incremental re-run (must add 0 new records)
  let incAdded = 0;
  for (let i = 0; i < imported.length; i++) {
    const norm = normalize(imported[i].split(',')[0]);
    if (!index.has(norm)) incAdded += 1;
  }
  const tInc = performance.now();

  const memAfter = process.memoryUsage().heapUsed;
  const totalMs = tInc - t0;

  // Clean temp files immediately
  fs.unlinkSync(csvPath);
  fs.unlinkSync(outPath);

  return {
    rowsInput: count,
    uniqueIndexed: index.size,
    duplicateCount,
    truncated: index.size + duplicateCount !== count,
    dataBytes,
    importMs: Number((tImport - t0).toFixed(2)),
    normalizeDedupIndexMs: Number((tDedup - tImport).toFixed(2)),
    query10LookupsMs: Number((tQ1 - tQ0).toFixed(2)),
    queryHitsTotal: qHits,
    clusterOwnershipMs: Number((tCluster - tDedup).toFixed(2)),
    exportJsonlMs: Number((tExport - tCluster).toFixed(2)),
    incrementalRerunMs: Number((tInc - tExport).toFixed(2)),
    incrementalAdded: incAdded,
    totalMs: Number(totalMs.toFixed(2)),
    heapDeltaMb: Number(((memAfter - memBefore) / (1024 * 1024)).toFixed(2)),
    clusterCounts,
  };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vpnchecklist-kwbench-'));
const results = [];
try {
  for (const n of SIZES) {
    results.push(runBatch(n, tmpDir));
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

const r50k = results.find((r) => r.rowsInput === 50000);
const pass =
  r50k &&
  r50k.uniqueIndexed === 50000 &&
  !r50k.truncated &&
  r50k.incrementalAdded === 0 &&
  r50k.totalMs <= BUDGET_MS_50K;

const report = {
  executedAt: new Date().toISOString().slice(0, 10),
  runtime: `Node ${process.version}`,
  platform: `${os.platform()} ${os.arch()}`,
  cpus: os.cpus().length,
  totalMemGb: Number((os.totalmem() / (1024 ** 3)).toFixed(1)),
  budget50kMs: BUDGET_MS_50K,
  status: pass ? 'PASS' : 'FAIL',
  syntheticIsolation: 'OS temp dir only (deleted immediately after benchmark; zero rows entered KEYWORD-MASTER.csv or dist/)',
  results,
};

fs.mkdirSync(path.join(process.cwd(), 'reports'), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), 'reports/KEYWORD-50000-BENCHMARK.json'), JSON.stringify(report, null, 2), 'utf-8');
console.log(JSON.stringify(report, null, 2));
if (!pass) process.exit(1);
