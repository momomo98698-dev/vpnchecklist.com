# PROJECT — VPN选购清单工程架构说明

## 技术选型与评估（Astro vs VitePress）

本项目最终选择 **Astro 5 静态优先架构 + TypeScript + Native CSS + Pagefind + IndexedDB + SQLite（仅私有离线层）**：
- 相比 VitePress，Astro 原生支持**零 JS 默认静态输出**与局部岛屿交互，非常适合方案 C 的深海蓝科技实验室首页、6 阶段检查清单、IndexedDB 试用笔记与现金流试算器，同时避免文档侧栏主题对定制布局的干扰。
- 公开构建产物 `dist/` 完全静态，无需持续运行 Node.js 服务，可直接适配 **Apache 静态主机** 与 **Cloudflare Pages**。
- 私有研究数据库 `private/database/vpnchecklist.sqlite` 与商业推广链接配置 `private/database/commercial-links.json` 与前端物理隔离，构建时仅导出审核后的静态事实切片。

## 核心目录结构

- `src/layouts/`：`BaseLayout.astro`（Plan C 页头/八项导航/页脚）、`TopicPageLayout.astro`（Answer-First + FAQPage 同步）
- `src/pages/`：首页、24 专题、79 品牌档案、5 交互工具、研究中心、万字支柱、12 原创文章、治理页、搜索与 XML/robots 端点
- `src/lib/`：纯 TypeScript 核心算法（`trial-checklist.ts`、`trial-notes.ts`、`cost-calculator.ts`、`refund-check.ts`、`metering.ts`、`research-metrics.ts`、`promo-loader.ts`、`topics-registry.ts`）
- `src/data/public/`：脱敏公共数据切片（`0` 推广链接泄漏）
- `private/`：私有导入清单、SQLite 关系库（31 张表）、商业链接配置（gitignored）
- `scripts/`：导入、验证、关键词引擎、50,000 行基准测试、SEO/内容/内链/隐私审计、E2E 与源码打包脚本
- `reports/`：可复算审计与基准报告
- `apache/`：Apache 静态部署示例 `.htaccess.example`
