import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const shotDir = path.join(root, 'screenshots');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(shotDir, { recursive: true });
fs.mkdirSync(reportsDir, { recursive: true });

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found. Build first.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(distDir, urlPath);
      if (urlPath.endsWith('/')) filePath = path.join(distDir, urlPath, 'index.html');
      else if (!path.extname(filePath) && fs.existsSync(path.join(filePath, 'index.html'))) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath)) {
        const nf = path.join(distDir, '404.html');
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : '404');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      if (process.env.INDEXABLE === 'false') {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      res.end(fs.readFileSync(filePath));
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

const { server, baseUrl } = await startServer();
const execPath = findChromeExecutable();
const browser = await chromium.launch({
  executablePath: execPath,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});

const consoleErrors = [];
const pageErrors = [];
const responsiveResults = [];
const featureChecks = {};

try {
  // 1. Multi-viewport responsive check on homepage (360 / 390 / 768 / 1280 / 1440 / 1920)
  for (const width of [360, 390, 768, 1280, 1440, 1920]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[${width}] ${m.text()}`); });
    page.on('pageerror', (e) => pageErrors.push(`[${width}] ${e.message}`));
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    const brokenImgs = await page.evaluate(() => Array.from(document.querySelectorAll('img')).filter((im) => !im.complete || im.naturalWidth === 0).length);
    const navCount = await page.locator('.purchase-nav-list a').count();
    const sceneCount = await page.locator('.scene-card').count();
    const timelineCount = await page.locator('.timeline-item').count();
    responsiveResults.push({ width, overflow, brokenImgs, navLinks: navCount, sceneCards: sceneCount, timelineSteps: timelineCount });

    if (width === 1920) {
      await page.screenshot({ path: path.join(shotDir, 'home-desktop-1920.png'), fullPage: false });
    } else if (width === 1440) {
      await page.screenshot({ path: path.join(shotDir, 'home-desktop-1440.png'), fullPage: true });
    } else if (width === 768) {
      await page.screenshot({ path: path.join(shotDir, 'home-tablet-768.png'), fullPage: true });
    } else if (width === 390) {
      await page.screenshot({ path: path.join(shotDir, 'home-mobile-390.png'), fullPage: true });
    }
    await ctx.close();
  }

  // 2. Functional E2E: Home notes -> reload -> shared IndexedDB on /tools/trial-notes/ + XSS check
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[func] ${m.text()}`); });
  page.on('pageerror', (e) => pageErrors.push(`[func] ${e.message}`));

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.fill('#hn-service', '测试服务X');
  await page.fill('#hn-experience', '<img src=x onerror="window.__xss=1">正常记录文本');
  await page.click('#hn-save-btn');
  await page.waitForTimeout(400);
  await page.reload({ waitUntil: 'networkidle' });
  const restoredVal = await page.inputValue('#hn-service');
  featureChecks.homeNotePersistedAfterReload = restoredVal === '测试服务X';

  await page.goto(`${baseUrl}/tools/trial-notes/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const sharedText = await page.textContent('#tn-list');
  const xssTriggered = await page.evaluate(() => Boolean(window.__xss));
  featureChecks.notesSharedAcrossPages = Boolean(sharedText && sharedText.includes('测试服务X'));
  featureChecks.xssBlockedAsPlainText = !xssTriggered && Boolean(sharedText && sharedText.includes('<img src=x'));
  // Check new decision filter & .ics button exist and filter cleanly
  await page.selectOption('#tn-filter-decision', 'keep');
  const keepEmpty = await page.textContent('#tn-count');
  await page.selectOption('#tn-filter-decision', 'all');
  const hasIcsBtn = await page.locator('#tn-export-ics').isVisible();
  featureChecks.notesDecisionFilterAndIcs = keepEmpty === '0' && hasIcsBtn;
  await page.screenshot({ path: path.join(shotDir, 'tool-trial-notes-1280.png'), fullPage: true });

  // 2b. Brand -> Checklist neutral prefill (?service=光速云, MUST keep unverified conclusion!)
  await page.goto(`${baseUrl}/brands/guangsuyun/`, { waitUntil: 'networkidle' });
  const prefillHref = await page.locator('a[href*="/tools/trial-checklist/?service="]').first().getAttribute('href');
  await page.goto(`${baseUrl}${prefillHref}`, { waitUntil: 'networkidle' });
  const prefilledName = await page.inputValue('#cl-service-name');
  const neutralConc = await page.textContent('#cl-conclusion');
  featureChecks.brandPrefillNeutral = prefilledName === '光速云' && neutralConc === '没有足够信息判断';

  // 3. Checklist required-fail & all-NA
  await page.goto(`${baseUrl}/tools/trial-checklist/`, { waitUntil: 'networkidle' });
  await page.click('#cl-all-na-btn');
  const allNaProg = await page.textContent('#cl-progress');
  featureChecks.checklistAllNaUnknown = allNaProg === '未知';
  await page.click('#cl-reset-btn');
  await page.selectOption('select[data-item-id="s2-official"]', 'fail');
  const reqFailConc = await page.textContent('#cl-conclusion');
  featureChecks.checklistRequiredFailBlocks = reqFailConc === '必要条件不满足';
  await page.screenshot({ path: path.join(shotDir, 'tool-checklist-1280.png'), fullPage: true });

  // 4. Cost calculator + A/B break-even comparator
  await page.goto(`${baseUrl}/tools/cost/`, { waitUntil: 'networkidle' });
  const total24 = await page.textContent('#r-24m');
  const breakEven = await page.textContent('#ab-breakeven');
  featureChecks.costCalcDefault240 = Boolean(total24 && total24.includes('240.00'));
  featureChecks.costAbBreakEven533 = Boolean(breakEven && breakEven.includes('5.33'));
  await page.click('#c-preset-unknown');
  const unk24 = await page.textContent('#r-24m');
  featureChecks.costCalcUnknownRenewal = Boolean(unk24 && unk24.includes('未知'));
  await page.screenshot({ path: path.join(shotDir, 'tool-cost-1280.png'), fullPage: true });

  // 5. Refund check
  await page.goto(`${baseUrl}/tools/refund-check/`, { waitUntil: 'networkidle' });
  await page.check('#rf-cancelled');
  const rfNote = await page.textContent('#rf-note');
  featureChecks.refundCancelDistinct = Boolean(rfNote && rfNote.includes('不会自动退回'));

  // 6. Compare tool
  await page.goto(`${baseUrl}/compare/`, { waitUntil: 'networkidle' });
  await page.click('#cmp-clear-btn');
  const emptyHidden = await page.locator('#cmp-empty').isHidden();
  featureChecks.compareClearShowsEmpty = !emptyHidden;

  // 7. Pagefind search queries (core, alias, long-tail, empty, unknown, special chars)
  const searchResults = {};
  for (const q of ['VPN', 'Clash Verge Rev', '流量倍率', 'VPN试用', '退款', '光速云', 'Kill Switch', '', '不存在的词XYZ999', '@!#$']) {
    await page.goto(`${baseUrl}/search/?q=${encodeURIComponent(q)}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    searchResults[q === '' ? '(empty)' : q] = await page.textContent('#pf-meta');
  }
  featureChecks.pagefindWorks =
    Boolean(searchResults['VPN']?.includes('共找到')) &&
    Boolean(searchResults['Clash Verge Rev']?.includes('共找到')) &&
    Boolean(searchResults['流量倍率']?.includes('共找到')) &&
    Boolean(searchResults['VPN试用']?.includes('共找到')) &&
    Boolean(searchResults['退款']?.includes('共找到')) &&
    Boolean(searchResults['光速云']?.includes('共找到')) &&
    Boolean(searchResults['Kill Switch']?.includes('共找到')) &&
    Boolean(searchResults['不存在的词XYZ999']?.includes('未找到'));

  await page.goto(`${baseUrl}/research/vpn-buying-checklist/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, 'pillar-1280.png'), fullPage: false });

  await page.goto(`${baseUrl}/articles/traffic-multiplier-and-billing/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, 'article-traffic-multiplier-1280.png'), fullPage: false });

  await page.goto(`${baseUrl}/brands/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, 'brands-directory-1280.png'), fullPage: false });

  await page.goto(`${baseUrl}/pricing/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, 'pricing-1280.png'), fullPage: false });

  await page.goto(`${baseUrl}/clients/clash-verge-rev/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, 'client-clash-1280.png'), fullPage: false });

  await page.goto(`${baseUrl}/brands/guangsuyun/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(shotDir, 'brand-guangsuyun-1280.png'), fullPage: true });

  // Mobile 390px spot-check across pillar, brands, and client pages + Esc menu dismissal
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileSubOverflow = {};
  for (const sub of ['/research/vpn-buying-checklist/', '/brands/', '/pricing/', '/clients/clash-verge-rev/']) {
    await page.goto(`${baseUrl}${sub}`, { waitUntil: 'networkidle' });
    mobileSubOverflow[sub] = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  }
  featureChecks.mobileSubpagesNoOverflow = Object.values(mobileSubOverflow).every((o) => !o);

  // Keyboard Tab focus & Escape dismissal check (T01)
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const firstFocusTag = await page.evaluate(() => document.activeElement?.tagName || '');
  await page.click('#nav-toggle-btn');
  await page.waitForTimeout(150);
  const menuOpenAfterClick = await page.evaluate(() => {
    const m = document.getElementById('purchase-nav-menu');
    return Boolean(m && (m.matches(':popover-open') || m.classList.contains('mobile-menu-fallback-open') || !m.hidden));
  });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const menuClosedAfterEsc = await page.evaluate(() => {
    const m = document.getElementById('purchase-nav-menu');
    if (!m) return false;
    if (m.hasAttribute('popover')) return !m.matches(':popover-open');
    return m.hidden || !m.classList.contains('mobile-menu-fallback-open');
  });
  featureChecks.keyboardTabAndEscOk = Boolean(firstFocusTag && firstFocusTag !== 'BODY' && menuOpenAfterClick && menuClosedAfterEsc);

  // WCAG luminance contrast check on key elements (desktop)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  const contrastReport = await page.evaluate(() => {
    const parseRgb = (s) => {
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(s || '');
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    };
    const lum = ({ r, g, b }) => {
      const ch = [r, g, b].map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const effectiveBg = (el) => {
      let cur = el;
      while (cur && cur !== document.documentElement) {
        const bg = parseRgb(getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0.5) return bg;
        cur = cur.parentElement;
      }
      return { r: 3, g: 27, b: 61, a: 1 }; // #031B3D
    };
    const check = (sel, minRatio) => {
      const el = document.querySelector(sel);
      if (!el) return { sel, ratio: null, ok: true };
      const fg = parseRgb(getComputedStyle(el).color);
      const bg = effectiveBg(el);
      if (!fg) return { sel, ratio: null, ok: true };
      const l1 = Math.max(lum(fg), lum(bg));
      const l2 = Math.min(lum(fg), lum(bg));
      const ratio = Number(((l1 + 0.05) / (l2 + 0.05)).toFixed(2));
      return { sel, ratio, ok: ratio >= minRatio };
    };
    return [
      check('#hero-heading', 3.0),
      check('.btn-primary', 4.5),
      check('.notes-panel h2', 4.5),
      check('.promo-card-white .btn-dark-action', 4.5),
    ];
  });
  featureChecks.wcagContrastOk = contrastReport.every((c) => c.ok);

  await ctx.close();

  // 8. No-JS core reading check
  const noJsCtx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(`${baseUrl}/research/vpn-buying-checklist/`, { waitUntil: 'domcontentloaded' });
  const noJsTextLen = await noJsPage.evaluate(() => (document.querySelector('main')?.textContent || '').length);
  featureChecks.noJsReadable = noJsTextLen > 5000;
  await noJsCtx.close();

  const report = {
    executedAt: '2026-12-30',
    browser: execPath ? 'system-chrome' : 'playwright-chromium',
    responsiveResults,
    featureChecks,
    contrastReport: typeof contrastReport !== 'undefined' ? contrastReport : [],
    searchResults,
    consoleErrors,
    pageErrors,
    screenshots: fs.readdirSync(shotDir).filter((f) => f.endsWith('.png')),
  };
  fs.writeFileSync(path.join(reportsDir, 'RESPONSIVE-REPORT.json'), JSON.stringify(report, null, 2), 'utf-8');
  console.log(JSON.stringify(report, null, 2));

  const anyOverflow = responsiveResults.some((r) => r.overflow || r.brokenImgs > 0);
  const anyFail = Object.values(featureChecks).some((v) => !v);
  if (anyOverflow || anyFail || consoleErrors.length > 0 || pageErrors.length > 0) {
    process.exit(1);
  }
} finally {
  await browser.close();
  server.close();
}
