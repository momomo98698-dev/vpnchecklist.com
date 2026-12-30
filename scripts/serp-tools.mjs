import fs from 'node:fs';
import path from 'node:path';

/**
 * Offline SERP snapshot importer & diff analyzer.
 * Never fabricates rankings, never performs unauthorized scraping.
 */
const mode = process.argv[2] || 'import';
const root = process.cwd();
const dir = path.join(root, 'private/research');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(dir, { recursive: true });
fs.mkdirSync(reportsDir, { recursive: true });

const snapFile = path.join(dir, 'serp-snapshots.json');

if (mode === 'import') {
  const existing = fs.existsSync(snapFile) ? JSON.parse(fs.readFileSync(snapFile, 'utf-8')) : [];
  fs.writeFileSync(path.join(reportsDir, 'SERP-SNAPSHOTS.json'), JSON.stringify({
    updatedAt: '2026-12-30',
    targetMarkets: {
      P0: ['Bing 中国大陆简体', 'Google 全球中文简体'],
      P1: ['Google 中国香港', 'Google 新加坡', 'Google 中国台湾（繁体优先）'],
      P2: ['Google 美国', 'Google 日本', 'Google 马来西亚（补充）'],
    },
    baselineNote: '前期普通公开检索20个查询、候选主机名40个、读取11个重点页面；指定地区直接排名快照为0，不得伪造Google或Bing地区名次。',
    snapshotCount: existing.length,
    snapshots: existing,
  }, null, 2), 'utf-8');
  fs.writeFileSync(path.join(reportsDir, 'SERP-RESULTS.json'), JSON.stringify({
    updatedAt: '2026-12-30',
    status: existing.length > 0 ? 'LOADED' : 'BLOCKED_no_regional_serp_snapshot',
    resultCount: 0,
  }, null, 2), 'utf-8');
  console.log(`[serp:import] snapshots=${existing.length} (no unauthorized scraping performed)`);
} else if (mode === 'diff') {
  console.log(JSON.stringify({
    mode: 'diff',
    status: 'NOT_RUN',
    reason: '当前仅具备普通公开检索线索，尚无两期同市场/同设备完整 Top10 区域快照，拒绝计算升降或退出率。',
  }, null, 2));
}
