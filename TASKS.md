# TASKS — 执行任务台账

| taskId | 范围 | 依赖 | 状态 | 核心产物 |
| :--- | :--- | :--- | :--- | :--- |
| T-001 | Phase 00 资料与环境审计 | — | PASS | `DATA-AUDIT.md`、`private/imports/source-manifest.json` |
| T-002 | 原创桌面硬件主视觉 WebP | — | PASS | `public/images/hero-desktop-lab.webp` (34KB) |
| T-003 | 品牌数据库 V4.1.1 幂等导入 | T-001 | PASS | `scripts/import_brands.py`、`private/database/vpnchecklist.sqlite`、`src/data/public/*.json` |
| T-004 | 方案 C 视觉体系与首页 | T-002 | PASS | `src/styles/global.css`、`src/layouts/BaseLayout.astro`、`src/pages/index.astro` |
| T-005 | 五大纯本地交互工具 | T-004 | PASS | `src/pages/tools/*.astro`、`src/pages/compare/index.astro` |
| T-006 | 24 专题 + 79 品牌档案 + 28 客户端独立页 | T-003 | PASS | `src/pages/**`、`src/content/topics-deep/*.md` |
| T-007 | 12 篇原创深度指南文章 | T-004 | PASS | `src/content/articles/*.md`（全部 ≥934 汉字） |
| T-008 | S++ 万字研究支柱（17 章双栏目录） | T-004 | PASS | `src/content/pillar/part1.md` + `part2.md`（15,189 汉字） |
| T-009 | 关键词引擎 V5.0 适配器 & 50,000 行基准 | T-003 | PASS | `reports/KEYWORD-MASTER.csv` (7,087)、`reports/KEYWORD-50000-BENCHMARK.json` (530.22ms) |
| T-010 | Vitest 单元测试（反例覆盖） | T-005 | PASS | 5 文件 / 26 用例全部通过 |
| T-011 | 生产构建 + 预览构建 + `astro check` 零警告 | T-008 | PASS | `dist/`（165 页、Pagefind 163 页 / 33,504 词）、0 err/warn/hint |
| T-012 | V4.3-Strict 内容/去重/内链/SEO/隐私门禁 | T-011 | PASS | `npm run release:check` 全绿、`reports/STRICT-V43-AUDIT.json` 零告警 |
| T-013 | Playwright 6 视口（360–1920px）+ 图片解码 E2E | T-011 | PASS | `npm run test:e2e`、`screenshots/*.png`（13 张） |
| T-014 | 最终验收报告与纯净源码 ZIP | T-012, T-013 | PASS | `ACCEPTANCE.md`、`private-release/vpnchecklist-com-20261230-src.zip` |
| T-015 | 离线 121,600 词库扩容 + 21 战略词验收 | T-009 | PASS | `scripts/expand-keywords-120k.mjs`、`private/reports/*`（物理隔离） |
| T-016 | 6 篇高意图新文章 + 4 聚合页 FAQ 深化 | T-015 | PASS | 171 HTML / 169 Sitemap / 98 FAQ 0 错位 / 0 低于底线 |
| T-017 | 工具联动（A/B对比、品牌预填、状态筛选与.ics） | T-005 | PASS | `cost-calculator.ts`、`trial-notes.ts` (v2)、28/28 单测、15/15 E2E |
| T-018 | 28 客户端分平台排障表 + 6 新文章上下文内链 | T-016 | PASS | `clients/[slug].astro`、6 专题内链、`crossPageDuplicateParagraphGroups: 0` |
| T-019 | CWV/a11y 实验室审计 + `.gitignore`/CI/`README.md` | T-017 | PASS | `reports/CWV-A11Y-AUDIT.json` (7/7 PASS)、`.github/workflows/ci.yml` |
| T-020 | 169页零缺口：Breadcrumb/377 FAQ/外链/17 OG | T-018 | PASS | `official-refs.json`、`generate-og-cards.mjs`、EFF 404 修复、0 缺口验证 |
