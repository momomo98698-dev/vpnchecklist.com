import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { isPromoEnabled } from './site-config';

export interface CommercialLinkRecord {
  brandId: string;
  brandName: string;
  canonicalPath: string;
  promoEnabled: boolean;
  affiliateUrl: string;
  promoCode: string | null;
  promoCodeNote: string;
  excludedPlanIds: string[];
  disclosure: string;
  rel: string;
  target: string;
  verifiedBy: string;
  confirmedOn: string;
}

type CompactEntry = [string, string?, string?, string[]?];

const DISCLOSURE_TEXT = '含推广链接，通过链接注册可能为本站带来佣金。';

let cachedKey: string | null = null;
let cachedMap: Record<string, CommercialLinkRecord> | null = null;

function isAuthorizedPromoId(bid: string): boolean {
  const m = /^JC-(\d{3})$/.exec(bid);
  if (!m) return false;
  const num = Number(m[1]);
  return num >= 1 && num <= 34;
}

function normalizeRecord(bid: string, rec: Partial<CommercialLinkRecord>): CommercialLinkRecord | null {
  if (!isAuthorizedPromoId(bid)) return null;
  if (rec.promoEnabled === false) return null;
  if (typeof rec.affiliateUrl !== 'string' || !/^https?:\/\//.test(rec.affiliateUrl)) return null;
  return {
    brandId: bid,
    brandName: typeof rec.brandName === 'string' ? rec.brandName : bid,
    canonicalPath: typeof rec.canonicalPath === 'string' ? rec.canonicalPath : '',
    promoEnabled: true,
    affiliateUrl: rec.affiliateUrl,
    promoCode: typeof rec.promoCode === 'string' && rec.promoCode.length > 0 ? rec.promoCode : null,
    promoCodeNote: typeof rec.promoCodeNote === 'string' ? rec.promoCodeNote : '',
    excludedPlanIds: Array.isArray(rec.excludedPlanIds)
      ? rec.excludedPlanIds.filter((x): x is string => typeof x === 'string')
      : [],
    rel: 'nofollow sponsored noopener',
    target: '_blank',
    disclosure: DISCLOSURE_TEXT,
    verifiedBy: typeof rec.verifiedBy === 'string' ? rec.verifiedBy : 'env_secret',
    confirmedOn: typeof rec.confirmedOn === 'string' ? rec.confirmedOn : '',
  };
}

/**
 * Parses a gzip+base64 encoded secret (COMMERCIAL_LINKS_GZB64) for CI / Cloudflare Pages builds
 * where private/database/commercial-links.json is intentionally absent from the public repository.
 * Strictly blocks JC-035..JC-079 even if tampered, and fails closed to {} on corrupt input.
 */
export function parseCommercialLinksGzB64(b64: string): Record<string, CommercialLinkRecord> {
  if (!b64 || typeof b64 !== 'string') return {};
  try {
    const gzBuf = Buffer.from(b64.trim(), 'base64');
    const jsonText = gunzipSync(gzBuf).toString('utf-8');
    const parsed = JSON.parse(jsonText) as Record<string, CompactEntry | Partial<CommercialLinkRecord>>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const filtered: Record<string, CommercialLinkRecord> = {};
    for (const [bid, val] of Object.entries(parsed)) {
      if (Array.isArray(val)) {
        const [affiliateUrl, promoCode, promoCodeNote, excludedPlanIds] = val;
        const norm = normalizeRecord(bid, {
          affiliateUrl,
          promoCode: promoCode || null,
          promoCodeNote: promoCodeNote || '',
          excludedPlanIds: Array.isArray(excludedPlanIds) ? excludedPlanIds : [],
        });
        if (norm) filtered[bid] = norm;
      } else if (val && typeof val === 'object') {
        const norm = normalizeRecord(bid, val);
        if (norm) filtered[bid] = norm;
      }
    }
    return filtered;
  } catch {
    return {};
  }
}

export function resetPromoLoaderCache(): void {
  cachedKey = null;
  cachedMap = null;
}

/**
 * Physical boundary loader:
 * - Returns {} whenever PROMO_ENABLED=false.
 * - Reads private/database/commercial-links.json ONLY at static build time (local builds).
 * - Falls back to process.env.COMMERCIAL_LINKS_GZB64 when the private file is absent (Cloudflare Pages secret env).
 * - Strictly blocks JC-035..JC-079 even if tampered.
 */
export function loadAuthorizedPromoLinks(): Record<string, CommercialLinkRecord> {
  if (!isPromoEnabled()) {
    return {};
  }

  const filePath = path.resolve(process.cwd(), 'private', 'database', 'commercial-links.json');
  const hasFile = fs.existsSync(filePath);
  const envSecret = process.env.COMMERCIAL_LINKS_GZB64?.trim() ?? '';
  const key = hasFile ? `file:${filePath}` : `env:${envSecret}`;

  if (cachedKey === key && cachedMap !== null) return cachedMap;

  let result: Record<string, CommercialLinkRecord> = {};
  if (hasFile) {
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, Partial<CommercialLinkRecord>>;
      for (const [bid, rec] of Object.entries(raw)) {
        const norm = normalizeRecord(bid, rec);
        if (norm) result[bid] = norm;
      }
    } catch {
      result = {};
    }
  } else if (envSecret) {
    result = parseCommercialLinksGzB64(envSecret);
  }

  cachedKey = key;
  cachedMap = result;
  return result;
}

export function getBrandPromoLink(brandId: string): CommercialLinkRecord | null {
  if (!isPromoEnabled()) return null;
  const all = loadAuthorizedPromoLinks();
  return all[brandId] ?? null;
}
