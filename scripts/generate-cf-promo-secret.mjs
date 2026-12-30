import fs from 'node:fs';
import path from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const srcPath = path.join(root, 'private', 'database', 'commercial-links.json');
const outPath = path.join(root, 'private', 'cloudflare-commercial-links-gzb64.txt');
const shouldCopy = process.argv.includes('--copy');

if (!fs.existsSync(srcPath)) {
  console.error('MISSING: private/database/commercial-links.json');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(srcPath, 'utf-8'));
const compact = {};

for (const [bid, rec] of Object.entries(raw)) {
  const m = /^JC-(\d{3})$/.exec(bid);
  if (!m) continue;
  const num = Number(m[1]);
  if (num < 1 || num > 34) continue;
  if (!rec || !rec.promoEnabled) continue;
  if (typeof rec.affiliateUrl !== 'string' || !/^https?:\/\//.test(rec.affiliateUrl)) continue;

  const hasExtra = Boolean(rec.promoCode) || Boolean(rec.promoCodeNote) || (Array.isArray(rec.excludedPlanIds) && rec.excludedPlanIds.length > 0);
  compact[bid] = hasExtra
    ? [rec.affiliateUrl, rec.promoCode || '', rec.promoCodeNote || '', Array.isArray(rec.excludedPlanIds) ? rec.excludedPlanIds : []]
    : [rec.affiliateUrl];
}

const compactJson = JSON.stringify(compact);
const gzBuf = gzipSync(Buffer.from(compactJson, 'utf-8'), { level: 9 });
const b64 = gzBuf.toString('base64');
const bytes = Buffer.byteLength(b64, 'utf-8');

// Verify lossless round-trip before writing
const roundTrip = JSON.parse(gunzipSync(Buffer.from(b64, 'base64')).toString('utf-8'));
for (const [bid, entry] of Object.entries(compact)) {
  const orig = raw[bid];
  const rt = roundTrip[bid];
  if (!rt || rt[0] !== orig.affiliateUrl) {
    throw new Error(`Round-trip URL mismatch for ${bid}`);
  }
  if ((entry[1] || '') !== (orig.promoCode || '')) {
    throw new Error(`Round-trip promoCode mismatch for ${bid}`);
  }
  if ((entry[2] || '') !== (orig.promoCodeNote || '')) {
    throw new Error(`Round-trip promoCodeNote mismatch for ${bid}`);
  }
  if (JSON.stringify(entry[3] || []) !== JSON.stringify(orig.excludedPlanIds || [])) {
    throw new Error(`Round-trip excludedPlanIds mismatch for ${bid}`);
  }
}

if (bytes >= 5000) {
  console.error(`ERROR: Encoded secret is ${bytes} bytes (>= 5000 byte Cloudflare Pages env var limit).`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, b64, { encoding: 'utf-8', mode: 0o600 });

let copiedToClipboard = false;
if (shouldCopy && process.platform === 'darwin') {
  const r = spawnSync('pbcopy', [], { input: b64, encoding: 'utf-8' });
  copiedToClipboard = r.status === 0;
}

console.log(JSON.stringify({
  status: 'OK',
  envVarName: 'COMMERCIAL_LINKS_GZB64',
  entries: Object.keys(compact).length,
  compactJsonBytes: Buffer.byteLength(compactJson, 'utf-8'),
  encodedBytes: bytes,
  cloudflareLimitBytes: 5120,
  outputFile: 'private/cloudflare-commercial-links-gzb64.txt',
  copiedToClipboard,
}, null, 2));
