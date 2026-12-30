# DECISIONS — 关键工程与研究决策记录

1. **D-01 采用方案 C 原版架构**：严格保留顶部横向八项选购导航、4×2 使用场景、六步流程与右侧本地笔记、底部快捷索引与右下角独立白底光速云商业推广卡。
2. **D-02 静态优先与隐私物理隔离**：采用 Astro 静态输出；私有数据库与推广链接放入 `private/`，公开构建读取 `src/data/public/`；个人试用笔记仅保存在浏览器 `IndexedDB`，绝不上传服务器或进入 Pagefind/Sitemap。
3. **D-03 收录开关环境化**：全站统一使用 `process.env.INDEXABLE !== 'false'`；生产构建 `build:production` 默认 `index, follow`，私有预览 `build:preview` 传入 `INDEXABLE=false` 输出 `noindex, nofollow` 且注入 `X-Robots-Tag`。
4. **D-04 推广开关物理隔离**：通过 `PROMO_ENABLED !== 'false'` 控制 `src/lib/promo-loader.ts`；关闭推广时 `dist/` 零推广链接泄漏，全部工具与研究输出保持 100% 一致。
5. **D-05 未知与阻塞诚实标注**：因缺乏授权多设备实测网络环境，原创研究三标 `BLOCKED`；因缺乏其他站点正文，跨站查重标 `NOT_RUN`；因缺乏两期同市场完整 Top10 区域快照，SERP 升降与退出率不计算。
6. **D-06 SQLite 零原生依赖**：私有数据库导入脚本使用 Python 标准库 `sqlite3`，避免 Node 22/24 原生 C++ 模块跨版本编译风险；静态站构建不依赖 SQLite。
