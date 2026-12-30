# 回退与恢复指南 (`ROLLBACK-GUIDE.md`)

## 1. 数据导入回退
- 私有数据库导入器（`scripts/import_brands.py`）先写入临时文件 `vpnchecklist.sqlite.tmp`，全部断言（79 品牌 / 34 推广 / 45 非推广 / 560 套餐行 / 716 报价分支 / 14 冲突 / 34 推广链接）通过后才原子替换正式数据库。
- 运行 `--dry-run` 可在不修改任何本地文件的情况下先核对数量与差异。
- 如需恢复旧快照，请在执行新导入前手动备份 `private/database/vpnchecklist.sqlite` 与 `src/data/public/` 至 `private/backups/`。

## 2. 静态构建回退
- `build:preview` 与 `build:production` 均为确定性静态输出，不修改上游数据库。
- 切换推广位开关：`PROMO_ENABLED=false npm run build:production` 可一键生成完全不含商业推广位的纯工具版本。
- 切换索引开关：`INDEXABLE=false npm run build:production` 可一键生成全站 `noindex, nofollow` 预览包。

## 3. 个人试用笔记回退
- 个人试用笔记存储在用户浏览器本地 IndexedDB（数据库名 `vpnchecklist-local-v1`）。
- 建议用户在 `/tools/trial-notes/` 定期导出 JSON 备份；清空浏览器站点数据后可通过“导入 JSON”完整还原。
