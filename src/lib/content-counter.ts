/**
 * Strict Unicode Han visible narrative counter & content audit helper.
 * Excludes HTML templates, header, nav, footer, TOC, code/pre, tables, script, style,
 * ads/promo blocks, hidden elements, FAQ duplicate blocks, and repeated paragraphs.
 */

export function countHanChars(text: string): number {
  const matches = text.match(/[\p{Script=Han}]/gu);
  return matches ? matches.length : 0;
}

export function stripNonNarrativeHtml(html: string): string {
  let s = html;
  // Prefer <article data-pillar-body> or <main> if present
  const pillarMatch = /<div[^>]*data-narrative-body[^>]*>([\s\S]*?)<\/div><!--\/narrative-body-->/i.exec(s);
  if (pillarMatch) {
    s = pillarMatch[1];
  } else {
    const mainMatch = /<main[^>]*>([\s\S]*?)<\/main>/i.exec(s);
    if (mainMatch) s = mainMatch[1];
  }

  // Remove excluded structural blocks
  const tagBlocks = [
    'script', 'style', 'noscript', 'header', 'nav', 'footer', 'aside',
    'table', 'figure', 'code', 'pre', 'svg', 'form', 'button',
  ];
  for (const tag of tagBlocks) {
    const re = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
    s = s.replace(re, ' ');
  }
  // Remove explicitly marked TOC, promo, FAQ, hidden, or UI chrome
  s = s.replace(/<([a-z0-9]+)\b[^>]*\b(?:data-exclude-wordcount|hidden|aria-hidden="true")[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  return s;
}

export function countDeduplicatedNarrativeHan(html: string): {
  totalRawHan: number;
  deduplicatedHan: number;
  uniqueParagraphs: number;
  duplicateParagraphsRemoved: number;
} {
  const stripped = stripNonNarrativeHtml(html);
  // Split by block boundaries
  const blocks = stripped
    .split(/<\/(?:p|h[1-6]|li|blockquote)>/i)
    .map((b) => b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((b) => b.length > 0);

  let totalRawHan = 0;
  let deduplicatedHan = 0;
  let duplicateParagraphsRemoved = 0;
  const seen = new Set<string>();

  for (const blk of blocks) {
    const han = countHanChars(blk);
    totalRawHan += han;
    const norm = blk.replace(/[^\p{Script=Han}a-zA-Z0-9]/gu, '');
    if (norm.length >= 16) {
      if (seen.has(norm)) {
        duplicateParagraphsRemoved += 1;
        continue;
      }
      seen.add(norm);
    }
    deduplicatedHan += han;
  }

  return {
    totalRawHan,
    deduplicatedHan,
    uniqueParagraphs: seen.size,
    duplicateParagraphsRemoved,
  };
}
