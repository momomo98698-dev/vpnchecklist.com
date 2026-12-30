<div align="center">
  <img src="public/favicon.svg" alt="VPN选购清单 Logo" width="72" height="72" />
  <h1>VPN选购清单 · VPN Checklist</h1>
  <p><strong>先试用，再判断，选对适合自己的 VPN。</strong></p>
  <p>
    方案 C 旗舰级 VPN 试用与选购决策平台、独立消费研究与知识博客<br />
    <a href="https://vpnchecklist.com/">vpnchecklist.com</a> · 联系与纠错 Telegram <code>@XXFF555333</code>
  </p>
  <p>
    <img alt="Astro 7 Static" src="https://img.shields.io/badge/Astro-7.5_Static-086B9A?style=flat-square&logo=astro&logoColor=white" />
    <img alt="TypeScript 6" src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Pagefind 1.6" src="https://img.shields.io/badge/Search-Pagefind_1.6-13F2F4?style=flat-square&logoColor=00142F" />
    <img alt="Node 22" src="https://img.shields.io/badge/Node-22_(%3E%3D20)-031B3D?style=flat-square&logo=node.js&logoColor=white" />
    <img alt="Vitest 5" src="https://img.shields.io/badge/Tests-28_Vitest_%7C_17_E2E-0E7A56?style=flat-square" />
    <img alt="Pages" src="https://img.shields.io/badge/Pages-171_HTML_%2F_169_Sitemap-086B9A?style=flat-square" />
    <img alt="FAQPage" src="https://img.shields.io/badge/Schema-377_FAQs_%2F_0_Mismatch-0E7A56?style=flat-square" />
    <img alt="Privacy" src="https://img.shields.io/badge/Data_Boundary-Zero_Private_Leaks-00142F?style=flat-square" />
  </p>
  <p>
    <a href="#核心工具零注册纯本地">核心工具</a> ·
    <a href="#数据与内容规模">规模统计</a> ·
    <a href="#架构与隐私边界">架构边界</a> ·
    <a href="#部署上线cloudflare-pages--apache">部署上线</a> ·
    <a href="#常用命令与质量门禁">命令门禁</a> ·
    <a href="#隐私与商业独立性">隐私声明</a>
  </p>
</div>

---

## 项目定位

`vpnchecklist.com` 严格基于用户确认的**原版方案 C**（深海蓝科技实验室视觉、桌面设备主视觉、横向八项选购导航、4×2 使用场景、六步试用时间线与右侧可编辑试用笔记）建设。

核心独立价值来自**可执行的试用清单、纯本地个人笔记、消费规则研究与真实费用计算**。用户在不购买任何服务、不注册账号的情况下，即可完整使用全部五项工具。

## 核心工具（零注册、纯本地）

| 工具 | 路由 | 核心能力 |
| :--- | :--- | :--- |
| **VPN 试用检查清单** | `/tools/trial-checklist/` | 6 大阶段、39 项核对规则；必要项失败不可被可选项抵消；支持从 79 家品牌档案无偏置预填服务名、本地保存、导出与打印 |
| **个人试用笔记** | `/tools/trial-notes/` | `IndexedDB v2` 本地存储，与首页右侧面板实时共享；支持决定标签（`拟留下 / 待复核 / 拟放弃`）、搜索筛选、JSON/CSV 导出（含公式防注入）、`.ics` 退订前 48 小时日历提醒与防 XSS 纯文本渲染 |
| **费用试算与倍率计算** | `/tools/cost/` | 按真实日历月份处理闰年与月末；未知续费绝不沿用首购优惠价；内置 **方案 A vs 方案 B 并排对比（自动算保本使用月数）**、流量倍率防重复乘与打印账单摘要 |
| **退款条件核对** | `/tools/refund-check/` | 严格分流官网、Apple App Store 与 Google Play 渠道，明确“取消自动续费 ≠ 退款成功”，不承诺退款成功 |
| **服务横向对比器** | `/compare/` | 并排比较独立 VPN 应用、机场订阅与代理 IP，支持添加、移除、只看差异与清空，缺失数据显式标为未知 |

## 数据与内容规模

> 当前版本：`V1.5.1`（2026-12-30）· 全量验收详见 [ACCEPTANCE.md](ACCEPTANCE.md) 与 [CHANGELOG.md](CHANGELOG.md)。

| 维度 | 实测指标 | 说明 |
| :--- | ---: | :--- |
| 构建网页 / Sitemap | `171` / `169` | `/search/` 与 `/404.html` 输出 `noindex, nofollow` 并排除出 `sitemap.xml` |
| 确认核心专题 | `24` | 顶部选购导航 8 + 使用场景 8 + 试用知识 8 |
| 授权品牌档案 | `79` | `JC-001`–`JC-034` 推广组（34）+ `JC-035`–`JC-079` 仅收录不推广（45）；主推 `光速云`（`JC-001`） |
| 套餐原始行 / 报价分支 | `560` / `716` | 含 14 行双值冲突冻结检出（2.50%）与 16 行零分支保留 |
| 客户端核对卡 | `28` | 附官方来源 HTTP 200 实测链接与分平台排障/回滚表，不托管第三方安装包 |
| 原创指南 / 独立研究 | `18` / `3` | 18 篇文章 900–1,334 纯汉字；研究三多设备实测因缺授权环境如实标 `BLOCKED` |
| S++ 万字研究支柱 | `15,189` 汉字 | `/research/vpn-buying-checklist/` 单页 17 章去重有效汉字（门禁要求 ≥ 10,000） |
| `FAQPage` JSON-LD | `377` 条 | 与可见 DOM 逐字一致，`0` 错位（覆盖全 18 文章、79 品牌、核心专题、研究与工具） |
| 定制分享图 / 站内索引 | `17` OG / `35,609` 词 | `1200×630` 深海蓝定制 JPEG（`public/og/`）；Pagefind 索引 `169` 公开页 |
| 内链拓扑与重复度 | `7,309` 边 / `0` 断链 | `0` 孤页、`0` 跨页重复免责段、`0` 高相似 5-gram 对（≥ 0.80）、`0` 超长标题（> 48 字符） |
| 单元测试 / 浏览器 E2E | `28/28` / `17/17` | Vitest 覆盖全部强制反例；Playwright 覆盖 360–1920px 六视口、`Tab`/`Escape` 与对比度断言 |

### 两套关键词词库边界

- **入库轻量切片**：`reports/KEYWORD-MASTER.csv`（**7,087 条**），由 `scripts/keywords-engine.mjs` 基于核心种子与授权实体生成，参与日常 `release:check`。
- **本地离线扩容库**：`private/reports/KEYWORD-MASTER.csv`（**121,600 条**，8 大方向各 15,200 + 21/21 战略词 ≥ 1,050；隔离 50,000 行性能基准 `358.83 ms` / `22.66 MB` 堆增量），严格物理隔离于 `.gitignore` 排除的 `private/` 目录，**绝不进入 GitHub 公开库、`dist/` 或 Pagefind 索引**。所有未核验指标均保持 `null`/空值。

## 架构与隐私边界

```mermaid
flowchart LR
    subgraph LocalPrivate["本地私有目录 (gitignored · 永不上公开库)"]
      DB["private/database/<br/>SQLite & 原始品牌库"]
      CL["private/database/<br/>commercial-links.json (34)"]
      KW["private/reports/<br/>121,600 离线词库"]
    end

    subgraph PublicRepo["公开源码仓库 (GitHub)"]
      SRC["src/data/public/<br/>审核后静态切片"]
      PAGES["src/pages/ & content/<br/>171 页 Astro 7 + MDX"]
      TOOLS["纯本地浏览器工具<br/>IndexedDB v2 / 无上传"]
    end

    subgraph Dist["dist/ 静态构建产物"]
      HTML["HTML + Sitemap (169)<br/>+ robots.txt (Allow: /)"]
      PF["Pagefind 索引<br/>(169 页 / 35,609 词)"]
      HDR["_headers 安全响应头<br/>(生产无 noindex)"]
    end

    DB -->|"import_brands.py 脱敏切片"| SRC
    CL -.->|"仅本地 build 注入 (缺失时自动降级 0 推广)"| PAGES
    SRC --> PAGES
    TOOLS --> PAGES
    PAGES --> HTML
    PAGES --> PF
    HDR --> Dist
```

### 关键目录说明

```text
├── src/
│   ├── components/         # 方案 C 导航、场景卡、时间线、笔记面板、工具与商业卡
│   ├── content/            # 18 篇原创指南、21 篇深度专题、S++ 支柱 17 章
│   ├── data/public/        # 审核后的品牌、套餐、客户端官方参考、FAQ 静态切片
│   ├── layouts/            # BaseLayout / TopicPageLayout（含 BreadcrumbList & OG 图）
│   ├── lib/                # 费用试算、退款规则、试用清单、IndexedDB 笔记、安全降级推广加载器
│   └── pages/              # 首页、24 专题、79 品牌、28 客户端、5 工具、研究与合规页
├── public/                 # _headers、favicon.svg、原创主视觉 WebP、17 张定制 OG 图
├── scripts/                # 导入、校验、构建、Pagefind、CWV/a11y、SEO/隐私审计、报告导出
├── tests/                  # Vitest 单元测试与反例套件
├── reports/                # 脱敏可复核报告台账（不含私有原始库、不含推广外链）
├── apache/                 # Apache 静态主机 .htaccess 示例（含 Pagefind MIME 规则）
├── docs/                   # Apache 部署指南、回退文档与工程说明
└── .github/workflows/      # ci.yml（check / test / build / release:check / 无推广隔离回归）
```

## 部署上线（Cloudflare Pages & Apache）

### 方式一：Cloudflare Pages（推荐，零配置 Node 22）

仓库已内置：
- `.node-version` = `22` 与 `package.json` `"engines": { "node": ">=20" }`
- `public/_headers`（含 `X-Frame-Options: SAMEORIGIN`、`X-Content-Type-Options: nosniff`、`Permissions-Policy`、`/robots.txt` 300s 缓存、`/sitemap.xml` & `/rss.xml` `max-age=0`、静态资源长期缓存，**生产环境绝不含 `X-Robots-Tag: noindex`**）
- `INDEXABLE` 环境变量默认逻辑：`process.env.INDEXABLE !== 'false'`（默认开启公网索引；仅在临时预发环境手动传入 `INDEXABLE=false` 关闭）

构建配置：
- **Build command**：`npm run build`
- **Build output directory**：`dist`
- **Node.js version**：自动识别 `.node-version`（`22`）

> **重要部署差异说明（保护私有商业参数）**：
> - **连接公开 GitHub 自动构建（推荐：加密环境变量注入）**：因 `private/database/commercial-links.json` 已被 `.gitignore` 严格排除，默认构建为纯工具无推广版（`0` 条推广外链）。如需在线上保留全部 **34 条已授权推广链接（含主推 `光速云`）**，请在本地运行 `npm run promo:cf-secret -- --copy` 生成压缩密串（`gzip+base64`，约 `1.8 KB`，低于 Cloudflare Pages 5 KB 限制），再于 **Cloudflare Pages → Settings → Environment variables（Production）** 添加 **Encrypt** 变量 `COMMERCIAL_LINKS_GZB64` 并重新部署。推广参数永不进入公开 GitHub 仓库。
> - **本地 `dist/` 直传**：也可直接执行 `npm run build:production && npm run release:check` 后通过 Cloudflare Pages Direct Upload / Wrangler 部署本地 `dist/` 产物。

### 方式二：Apache 静态主机

详见 [docs/APACHE-GUIDE.md](docs/APACHE-GUIDE.md) 与 [apache/.htaccess.example](apache/.htaccess.example)（已包含 `.pf_fragment` / `.pf_index` / `.pf_meta` MIME 声明与单跳规范化规则）。

## 常用命令与质量门禁

```bash
npm install                   # 安装依赖
npm run dev                   # 本地开发预览（默认 INDEXABLE=false）
npm run check                 # astro check 类型与模板校验（0/0/0）
npm test                      # Vitest 单元测试（28/28 覆盖强制反例）
npm run build:preview         # 私有预览构建（INDEXABLE=false, 注入 X-Robots-Tag: noindex）
npm run build:production      # 生产构建（INDEXABLE=true, Allow: /）+ Pagefind 索引
npm run release:check         # 全量 7 道门禁（数据/单测/词库/内容/内链/SEO/隐私）
npm run audit:cwv             # 实验室 CWV / 无障碍检查
npm run test:e2e              # Playwright 六视口（360–1920px）+ 键盘/对比度验证
npm run keywords:expand       # 生成隔离的 121,600 条离线词库（写入 private/reports/）
npm run keywords:benchmark    # 隔离 1k / 10k / 50k 行关键词引擎性能基准
npm run indexnow:dry-run      # IndexNow 安全预览模式（未授权不主动外发）
npm run package:src           # 清理旧包并打包轻量纯净纯源码 ZIP（不含 private/）
```

### 自动化 CI 门禁

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) 在每次 PR 与 `main` 分支推送时自动执行：`npm run check`、`npm test`、`npm run build:production`、`npm run release:check`，以及 `PROMO_ENABLED=false` 无推广隔离回归检查。CI **不会**自动发布上线或向搜索引擎提交索引。

## 隐私与商业独立性

- **本地数据原则**：个人试用笔记与清单状态仅保存于用户浏览器本地 `IndexedDB`，不会上传服务器、不进入 Pagefind 或 Sitemap。
- **商业披露原则**：推广外链均附加 `target="_blank" rel="nofollow sponsored noopener"` 并在附近显式披露“含推广链接，通过链接注册可能为本站带来佣金”；将 `PROMO_ENABLED=false` 构建后推广链接为 `0`，试用结论、费用试算、退款核对与客观比较逻辑完全不变。
- **真实边界声明**：当前 79 家品牌商家官网实时条款（续费/退款/隐私细则）核验仍为 `0/79`，研究三多设备实测因缺授权测试环境如实标记 `BLOCKED`，上线后真实 Apache 环境校验标记 `NOT_RUN`。
- **联系与纠错**：Telegram `@XXFF555333` 仅用于本站内容纠错与反馈，不代表任何品牌官方客服。
