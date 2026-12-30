# CHANGELOG

## 1.5.1 — 2026-12-30（预防性 V4.2 审计 P2 修复与复测）
- 修复 `ISS-001`（`C01`）：从 `src/pages/robots.txt.ts` 生产分支移除 `Disallow: /search/`，避免阻碍搜索引擎读取 `/search/` 页面上的 `noindex, nofollow` 元标签。
- 修复 `ISS-002`（`T03`）：在 `apache/.htaccess.example` 中显式补充 `.pf_fragment` / `.pf_index` / `.pf_meta` 的 `application/octet-stream` MIME 声明。
- 在 `scripts/run-e2e.mjs` 新增键盘 `Tab` 移焦、移动端 `Escape` 关闭弹窗菜单与核心元素 WCAG 对比度实测断言（`17/17` 全绿）。

## 1.5.0 — 2026-12-30（169 公开页 SEO/GEO/AEO 零缺口升级 + 失效外链修复）
- **修复真实 HTTP 404 外链**：联网实测发现 `https://ssd.eff.org/choices/choosing-vpn-thats-right-you` 返回 404，已全量替换为实测 HTTP 200 的 `https://ssd.eff.org/module/choosing-vpn-thats-right-you`（涵盖 6 处源码文件与导出报告）。
- **一手官方权威外链核验挂载**：新增 [official-refs.json](src/data/public/official-refs.json)，为全部 **28 款客户端**（GitHub 官方仓库、Apple App Store 官方应用页与官方站点）及 **15 篇缺少正内外链的文章**（NIST、IETF RFC、Visa、Apple/Google Play、OpenWrt、Proton VPN、EFF、WireGuard、Cloudflare）挂载实测 HTTP 200 来源（`noExtArt: 0`、`noExtCli: 0`）。
- **结构化与问答零缺口**：补齐全部 14 页 `BreadcrumbList`（`noBc: 0`）；为早期 12 篇文章、`/methodology/`、研究中心及 3 项研究、3 大工具页及全部 **79 家品牌档案**补齐数据驱动差异化 `FAQPage` JSON-LD，全站校验升至 **377 条 / 0 错位**（`crossPageDuplicateParagraphGroups` 维持 `0`）。
- **标题、描述与专属 OG 分享图**：精简 8 个偏长标题（全站 **0 页 > 48 字符**），扩充 `/editorial-policy/` 描述（`shortDesc: 0`）；新增 [generate-og-cards.mjs](scripts/generate-og-cards.mjs) 用 `sharp` 生成 **17 张定制 `1200×630` 深海蓝 OG JPEG 分享图**（`customOg: 17`）。

## 1.4.0 — 2026-12-30（工具联动、CWV/a11y 实验室审计、分平台排障与仓库隔离）
- **仓库隐私与 CI**：将 `.gitignore` 与 [package-src.mjs](scripts/package-src.mjs) 收紧为排除整个 `private/` 目录；更新 `README.md` 区分 `reports/KEYWORD-MASTER.csv`（7,087）与 `private/reports/KEYWORD-MASTER.csv`（121,600）；新增 `.github/workflows/ci.yml` PR/推送门禁（仅执行检查与双构建回归，不自动部署或提交索引）。
- **三大工具联动升级**：
  - 费用试算器（`/tools/cost/`）：新增 `compareCostPlans` **方案 A vs 方案 B 并排对比**（跨币种与未知续费防误算、自动算保本使用月数）、一键复制对比链接与打印账单摘要。
  - 品牌档案 → 试用清单联动：79 家 `/brands/<slug>/` 新增无偏置“用试用清单核验”入口，仅安全预填服务名，绝不预设任何倾向结论。
  - 个人试用笔记（`/tools/trial-notes/`）：数据结构升至 `v2`（向后兼容旧记录），新增决定标签筛选（拟留下 / 待复核 / 拟放弃）与 RFC 5545 `.ics` 退订前 48 小时提醒本地导出（单测捕获并修复 `escapeIcsText` 转义顺序 bug）。
- **内容与排障加深**：28 个 `/clients/<slug>/` 详情页新增按各自平台生成的“典型故障 + 核查项 + 安全回滚”排障表；在 6 篇高意图新文章对应的核心专题页补挂上下文内链（`crossPageDuplicateParagraphGroups` 维持 `0`）。
- **CWV / 无障碍实验室审计**：新增 [audit-cwv-a11y.mjs](scripts/audit-cwv-a11y.mjs)，7 个重点页全部 **`PASS`**（`totalIssues: 0`，LCP 384–712 ms，CLS 0–0.0049，0 缺 alt，0 无标签控件，支持 `prefers-reduced-motion`）。

## 1.3.0 — 2026-12-30（离线 121,600 词库扩容 + 高意图入口与六视口验收）
- 新增物理隔离的离线关键词扩容引擎 [expand-keywords-120k.mjs](scripts/expand-keywords-120k.mjs)，输出至 `private/reports/`（已加入 `.gitignore` 与打包排除，严禁进入 `dist/`）：**8 大通用方向各 15,200 条唯一规范词（合计 121,600，0 重复，未核验指标全 `null`）**，**21 个 P0/P1 专属战略词全部 ≥1,050（最小 1,050 / 最大 2,099）**，50,000 行隔离性能基准 **358.83 ms**。
- 新增 6 篇高意图原创独立入口文章（`/articles/airport-trial-checklist/`、`traffic-multiplier-and-billing/`、`vpn-free-trial-vs-money-back/`、`credit-card-chargeback-vs-refund/`、`family-and-multi-device-limits/`、`openwrt-router-vpn-compatibility/`，全部 **900–1,119 纯汉字** + 专属 `FAQPage`），全站扩至 **171 HTML / 169 Sitemap / 35,425 Pagefind 词**。
- 深化 `/brands/`（703）、`/pricing/`（747）、`/reviews/`（881）、`/articles/`（951）聚合页并补齐专属 `FAQPage` JSON-LD（全站校验升至 **98 条 0 错位**）；修正 `/clients/` `ItemList` 为独立页 URL。
- 完成 `production` 与 `PROMO_ENABLED=false` 双构建隐私审计（均 **PASS**，no-promo 版 0 推广链接泄露且重建独立 Pagefind）；扩展 Playwright E2E 至 **六视口（360 / 390 / 768 / 1280 / 1440 / 1920px）**、图片完整解码检查与 10 种 Pagefind 搜索用例。

## 1.2.0 — 2026-12-30（V4.3-Strict 硬门禁全绿）
- 扩写 8 篇低于底线的页面（`monthly.md`、`annual.md`、`methodology.md`、`personal-trial-record-template.md`、`research/` 及其 3 个原创研究子页），全站 `S/A` 核心枢纽均达 **2,218–2,704 汉字**，场景/指南/研究/文章均达 **934–2,361 汉字**，万字支柱维持 **15,189 汉字**。
- 消除全部 39 组跨页重复免责段落（`crossPageDuplicateParagraphGroups: 0`），`中文 5-gram Jaccard >= 0.80` 高相似对保持 **0**，`<title> > 65` 字符保持 **0**。
- 清除全部 3 处常数列表格告警（`/brands/` 改为 `条款完整度`、`/monthly/` 改为 `算 ¥金额`、`/pricing/` 改为 `折算参考` 并将全局规则移入表题），实现 `constantTableColsCount: 0`。
- 万字支柱页桌面端升级为双栏粘性目录布局（`290px` 左侧目录 + 自适应主阅读栏），消除右侧空白；首页直链 `/research/multi-device-study/` 与 `/reviews/`。
- `astro check` 达成 **0 errors / 0 warnings / 0 hints**（93 文件）；新增 `scripts/export-chapter26-reports.mjs` 导出第 26 章全量精确命名 CSV/JSON/MD 报告。
- Playwright E2E 新增 `/brands/`、`/pricing/`、`/clients/clash-verge-rev/` 桌面截图及 390px 移动溢出抽检（11 张截图，12/12 交互全绿）。

## 1.1.0 — 2026-12-30
- 深度扩写 21 篇核心专题正文（`src/content/topics-deep/`，新增 **30,091** 纯正文汉字）：`S+` 专题均达 2,218–2,704 汉字，`S` 专题 1,555–1,754 汉字，`A` 专题 1,079–1,335 汉字。
- 拆分上线 **28 个独立代理/VPN客户端核对页**（`/clients/<slug>/`），全站由 137 扩展至 **165 页**，Pagefind 索引扩展至 **163 页 / 31,932 词**，FAQPage 校验扩展至 **75 条 0 错位**。
- 补齐全部 16 份 Section 24 缺失报告台账（总计 **41 份**），新增安全默认 `--dry-run` 的 IndexNow 脚本，关键词词库扩展至 **7,087 条真实授权词**（0 虚构指标）。
- 完成首页底部三栏等高对齐、六步流程芯片单行对齐、首屏按钮分组、768px 平板小卡及万字支柱语义断行等全部排版细节打磨。

## 1.0.0 — 2026-12-30
- 完成 Phase 00–07 本地工程落地（方案 C 原版结构、深海蓝科技实验室视觉、原创桌面硬件 WebP 主视觉）。
- 完成 79 家机场品牌数据库导入（560 套餐行、716 报价分支、34 推广 / 45 非推广、14 双值冲突冻结、64 同周期线索、6,836 原始关键词、876 内部 AEO 草稿），实现 31 表 SQLite 存储与公共/私有物理隔离。
- 完成 24 个已确认专题、79 个品牌事实档案、12 篇原创深度指南、3 项原创研究（研究三实测如实标 BLOCKED）及 S++ 17 章万字研究支柱。
- 完成 5 项纯本地交互工具：VPN试用检查清单、个人试用笔记（IndexedDB 跨页共享 + 防 XSS + CSV 防注入）、费用试算与流量倍率计算器、退款条件核对工具、服务横向对比器。
- 完成本地 SEO/GEO/AEO 关键词引擎 V5.0 适配器及隔离 1,000 / 10,000 / 50,000 行性能基准测试。
- 完成 Pagefind 搜索索引、Unit Tests、E2E 浏览器多断点验证（360/390/768/1280/1440px）、Apache 部署示例与纯净轻量源码 ZIP 打包。
