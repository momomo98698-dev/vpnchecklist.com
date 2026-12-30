# Apache 静态部署指南 (`APACHE-GUIDE.md`)

当前环境未提供真实 Apache 服务器，因此 Apache 实机验证状态标记为 **`NOT_RUN`**。以下提供已准备好的配置文件与上线前核查清单。

## 配置文件位置
- 仓库内示例：[apache/.htaccess.example](../apache/.htaccess.example)
- 静态产物目录：`dist/`（由 `npm run build:production` 生成）

## 启用前必查项
1. 确认 Apache 版本及已启用模块：`mod_rewrite`、`mod_headers`、`mod_deflate`、`mod_mime`。
2. 确认站点 VirtualHost 已配置 `AllowOverride All`（或将 `.htaccess.example` 规则合并进主配置）。
3. 确认 `DirectoryIndex index.html` 与 `ErrorDocument 404 /404.html` 生效，深层目录刷新返回真实 `200`，不存在路径返回真实 `404`。
4. 确认 `http://` 与 `www.vpnchecklist.com` 通过**单跳 301** 重定向至 `https://vpnchecklist.com/`。
5. 确认 `.wasm`（Pagefind 必需）返回 `application/wasm` MIME 类型与正常压缩/缓存头。
6. 确认 `private/`、`reports/`、`scripts/`、`tests/`、`.sqlite`、`.zip` 等文件绝不上传至公开 Web 根目录。
7. 确认 `robots.txt`、`sitemap.xml` 与各页 Canonical 均为 `https://vpnchecklist.com/...` 且不包含 `noindex`（预览环境除外）。

## 可移植性说明
静态产物同时原生适配 Cloudflare Pages（已内置 `.node-version` = `22`、`package.json` `engines.node >= 20` 与 `public/_headers`）。未经明确授权禁止自动创建云项目、修改 DNS 或推送代码。
