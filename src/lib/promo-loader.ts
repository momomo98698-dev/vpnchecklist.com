import fs from 'node:fs';
import path from 'node:path';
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

let cachedMap: Record<string, CommercialLinkRecord> | null = null;

/**
 * Physical boundary loader:
 * - Reads private/database/commercial-links.json ONLY at static build time.
 * - Returns empty object whenever PROMO_ENABLED=false or private commercial config is absent.
 * - Strictly blocks JC-035..JC-079 even if tampered.
 */
export function loadAuthorizedPromoLinks(): Record<string, CommercialLinkRecord> {
  if (!isPromoEnabled()) {
    return {};
  }
  if (cachedMap !== null) return cachedMap;

  const filePath = path.resolve(process.cwd(), 'private', 'database', 'commercial-links.json');
  if (!fs.existsSync(filePath)) {
    cachedMap = {};
    return cachedMap;
  }

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, CommercialLinkRecord>;
    const filtered: Record<string, CommercialLinkRecord> = {};
    for (const [bid, rec] of Object.entries(raw)) {
      const m = /^JC-(\d{3})$/.exec(bid);
      if (!m) continue;
      const num = Number(m[1]);
      if (num >= 1 && num <= 34 && rec.promoEnabled && typeof rec.affiliateUrl === 'string' && /^https?:\/\//.test(rec.affiliateUrl)) {
        filtered[bid] = {
          ...rec,
          rel: 'nofollow sponsored noopener',
          target: '_blank',
          disclosure: '含推广链接，通过链接注册可能为本站带来佣金。',
        };
      }
    }
    cachedMap = filtered;
    return cachedMap;
  } catch {
    cachedMap = {};
    return cachedMap;
  }
}

export function getBrandPromoLink(brandId: string): CommercialLinkRecord | null {
  if (!isPromoEnabled()) return null;
  const all = loadAuthorizedPromoLinks();
  return all[brandId] ?? null;
}
