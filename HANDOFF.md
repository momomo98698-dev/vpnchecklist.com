# HANDOFF — 工程交接与本地预览说明

## 1. 本地私有预览（仅监听 127.0.0.1，强制 noindex）

```bash
npm install
npm run build:preview
npx astro preview --host 127.0.0.1 --port 4321
```

（或直接用任意本地静态服务器托管 `dist/` 目录，预览构建已在 `robots.txt`、`<meta name="robots">` 及 `_headers` 写入 `noindex, nofollow`。）

## 2. 生产候选构建（待真人审核及部署授权后使用）

```bash
npm run build:production
npm run release:check
```

若需要无商业推广纯净版本：
```bash
PROMO_ENABLED=false npm run build:production
```

## 3. 私有数据与重新导入

- 原始数据库 TXT 与 34 条授权推广链接不会随开源/纯源码 ZIP 分发，以防止凭据与私有资料扩散。
- 在具备授权资料目录的环境中重新导入：
  ```bash
  BRAND_SOURCE_DIR="<授权资料目录>" python3 scripts/import_brands.py --dry-run
  BRAND_SOURCE_DIR="<授权资料目录>" python3 scripts/import_brands.py
  ```

## 4. 关键文档索引

- 定位与视觉：[SITE-DNA.md](SITE-DNA.md)
- 架构说明：[PROJECT.md](PROJECT.md)
- 资料核对：[DATA-AUDIT.md](DATA-AUDIT.md)
- 决策记录：[DECISIONS.md](DECISIONS.md)
- 最终验收：[ACCEPTANCE.md](ACCEPTANCE.md)
- Apache 部署：[docs/APACHE-GUIDE.md](docs/APACHE-GUIDE.md)
- 回退指南：[docs/ROLLBACK-GUIDE.md](docs/ROLLBACK-GUIDE.md)
