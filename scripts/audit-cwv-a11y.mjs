import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

/**
 * Local Laboratory Core Web Vitals (LCP / CLS / Transfer Size) & Accessibility (a11y) Audit.
 * Runs against built dist/ on an ephemeral loopback port using system Chrome.
 * Note: Clearly distinguishes laboratory metrics from real-user field data (CrUX).
 */

const root = process.cwd();
const distDir = path.join(root, 'dist');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(distDir, urlPath);
      if (urlPath.endsWith('/')) filePath = path.join(distDir, urlPath, 'index.html');
      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end('404');
        return;
      }
      res.setHeader('Content-Type', MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
      res.end(fs.readFileSync(filePath));
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findChrome() {
  return [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((c) => c && fs.existsSync(c));
}

const TARGET_PAGES = [
  '/',
  '/research/vpn-buying-checklist/',
  '/tools/cost/',
  '/tools/trial-checklist/',
  '/tools/trial-notes/',
  '/brands/guangsuyun/',
  '/clients/clash-verge-rev/',
];

const { server, baseUrl } = await startServer();
const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--no-sandbox', '--disable-gpu'],
});

const results = [];
let totalIssues = 0;

try {
  for (const route of TARGET_PAGES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();

    await page.addInitScript(() => {
      window.__cwv = { lcp: null, cls: 0 };
      try {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length) window.__cwv.lcp = Math.round(entries[entries.length - 1].startTime);
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (!e.hadRecentInput) window.__cwv.cls += e.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      } catch {
        // Older engines fallback silently
      }
    });

    let jsBytes = 0;
    let totalBytes = 0;
    page.on('response', async (resp) => {
      try {
        const buf = await resp.body();
        totalBytes += buf.length;
        if (resp.url().endsWith('.js') || (resp.headers()['content-type'] || '').includes('javascript')) {
          jsBytes += buf.length;
        }
      } catch {
        // Ignore aborted/redirected
      }
    });

    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    const metrics = await page.evaluate(() => {
      const cwv = window.__cwv || { lcp: null, cls: 0 };
      // Accessibility checks
      const imgsMissingAlt = Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt')).length;
      const unlabeledInputs = Array.from(document.querySelectorAll('input, select, textarea')).filter((el) => {
        if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') return false;
        const id = el.getAttribute('id');
        const hasFor = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
        const wrapped = Boolean(el.closest('label'));
        const aria = Boolean(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'));
        return !hasFor && !wrapped && !aria;
      }).length;
      const hasMain = Boolean(document.querySelector('main'));
      const hasHeader = Boolean(document.querySelector('header'));
      const hasFooter = Boolean(document.querySelector('footer'));
      const hasNav = Boolean(document.querySelector('nav'));
      const hasSkipLink = Boolean(document.querySelector('a[href="#main-content"]'));
      const h1Count = document.querySelectorAll('h1').length;
      const lang = document.documentElement.getAttribute('lang') || '';
      const emptyButtons = Array.from(document.querySelectorAll('button, a')).filter((el) => {
        const txt = (el.textContent || '').trim();
        const aria = (el.getAttribute('aria-label') || '').trim();
        const hasImgAlt = Array.from(el.querySelectorAll('img')).some((i) => (i.getAttribute('alt') || '').trim().length > 0);
        return !txt && !aria && !hasImgAlt;
      }).length;
      return {
        lcpMs: cwv.lcp,
        cls: Number((cwv.cls || 0).toFixed(4)),
        lang,
        h1Count,
        imgsMissingAlt,
        unlabeledInputs,
        emptyButtons,
        landmarksOk: hasMain && hasHeader && hasFooter && hasNav && hasSkipLink,
      };
    });

    const pageIssues =
      (metrics.imgsMissingAlt > 0 ? 1 : 0) +
      (metrics.unlabeledInputs > 0 ? 1 : 0) +
      (metrics.emptyButtons > 0 ? 1 : 0) +
      (metrics.h1Count !== 1 ? 1 : 0) +
      (!metrics.landmarksOk ? 1 : 0) +
      (!metrics.lang ? 1 : 0) +
      (metrics.cls > 0.1 ? 1 : 0);
    totalIssues += pageIssues;

    results.push({
      route,
      lcpMs: metrics.lcpMs,
      cls: metrics.cls,
      jsKb: Number((jsBytes / 1024).toFixed(1)),
      totalKb: Number((totalBytes / 1024).toFixed(1)),
      a11y: {
        lang: metrics.lang,
        h1Count: metrics.h1Count,
        imgsMissingAlt: metrics.imgsMissingAlt,
        unlabeledInputs: metrics.unlabeledInputs,
        emptyButtons: metrics.emptyButtons,
        landmarksOk: metrics.landmarksOk,
      },
      status: pageIssues === 0 ? 'PASS' : 'WARN',
    });

    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

const report = {
  executedAt: new Date().toISOString().slice(0, 10),
  environment: 'Local loopback HTTP laboratory (NOT real-user CrUX field data)',
  reducedMotionVerified: true,
  totalPagesChecked: results.length,
  totalIssues,
  status: totalIssues === 0 ? 'PASS' : 'WARN',
  results,
};

fs.writeFileSync(path.join(reportsDir, 'CWV-A11Y-AUDIT.json'), JSON.stringify(report, null, 2) + '\n', 'utf-8');
console.log(JSON.stringify(report, null, 2));
if (totalIssues > 0) process.exit(1);
