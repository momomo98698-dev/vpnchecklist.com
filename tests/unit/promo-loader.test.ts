import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { gzipSync } from 'node:zlib';
import {
  parseCommercialLinksGzB64,
  resetPromoLoaderCache,
} from '@/lib/promo-loader';

describe('promo-loader COMMERCIAL_LINKS_GZB64 secret support', () => {
  const origEnv = process.env.COMMERCIAL_LINKS_GZB64;

  beforeEach(() => {
    resetPromoLoaderCache();
  });

  afterEach(() => {
    if (origEnv === undefined) delete process.env.COMMERCIAL_LINKS_GZB64;
    else process.env.COMMERCIAL_LINKS_GZB64 = origEnv;
    resetPromoLoaderCache();
  });

  it('decodes compact gzip+base64 payload for JC-001..034 with strict rel and disclosure', () => {
    const sample = {
      'JC-001': ['https://example.invalid/register?code=demo', 'TESTCODE', '仅作测试', ['JC-001-P01', 'JC-001-P02']],
      'JC-034': ['https://example.invalid/jc34'],
    };
    const b64 = gzipSync(Buffer.from(JSON.stringify(sample), 'utf-8')).toString('base64');
    const out = parseCommercialLinksGzB64(b64);

    expect(Object.keys(out)).toEqual(['JC-001', 'JC-034']);
    expect(out['JC-001'].affiliateUrl).toBe('https://example.invalid/register?code=demo');
    expect(out['JC-001'].promoCode).toBe('TESTCODE');
    expect(out['JC-001'].promoCodeNote).toBe('仅作测试');
    expect(out['JC-001'].excludedPlanIds).toEqual(['JC-001-P01', 'JC-001-P02']);
    expect(out['JC-001'].rel).toBe('nofollow sponsored noopener');
    expect(out['JC-001'].target).toBe('_blank');
    expect(out['JC-001'].disclosure).toContain('含推广链接');
    expect(out['JC-034'].promoCode).toBeNull();
  });

  it('strictly blocks JC-035..079 and non-http URLs even if injected into secret env', () => {
    const tampered = {
      'JC-002': ['javascript:alert(1)'],
      'JC-035': ['https://example.invalid/unauthorized'],
      'JC-079': ['https://example.invalid/unauthorized2'],
      'INVALID': ['https://example.invalid/badid'],
    };
    const b64 = gzipSync(Buffer.from(JSON.stringify(tampered), 'utf-8')).toString('base64');
    const out = parseCommercialLinksGzB64(b64);
    expect(out).toEqual({});
  });

  it('fails closed to empty object on corrupt base64/gzip/JSON input', () => {
    expect(parseCommercialLinksGzB64('')).toEqual({});
    expect(parseCommercialLinksGzB64('not-valid-gzip-data!!!')).toEqual({});
  });
});
