# AI 图表案例库

供 AI 和开发者按单个图表特性查找实现方法的案例库。启动后可从顶部导航打开「Chart Reference MCP」 (`?page=ai-guide`)。预览站和命令行共用 `demos/` 下的 `meta.json`。

```sh
npm ci
npm run dev
npm run build
npm run search -- 滚动图例 总数联动
```

案例目录包含 `meta.json`、`demo.js`、可选的样式和说明。`demo.js` 默认导出 `mount(host)`，挂载图表并返回清理函数。`meta.json` 记录标题、`id`、`path`、类型、标签、摘要、依赖版本和来源。站内预览可切换到源码。

跨项目查询使用 `$chart-example-search`。仓库中的 `skills/chart-example-search/` 是 Skill 源文件。移动仓库时同步更新用户级 Skill 里的检索脚本路径。

## 只读 MCP

构建时生成 `dist/catalog.json` 和 `dist/case-media/`，由 GitHub Pages 随网站发布。Worker 从 `CATALOG_SITE` 读取索引，提供 `search_cases` 和 `get_case`。详情工具在缩略图可用且不超过 512 KiB 时返回 PNG 图片，同时提供案例详情和源码链接。

使用 Node.js 22 或更新版本。先运行 `npm run build`，再启动静态预览和本地 Worker，各占一个终端。

```sh
npm run build
npx vite preview --host 127.0.0.1 --port 4199 --strictPort
npm run mcp:dev -- --port 8791 --var CATALOG_SITE:http://127.0.0.1:4199/
```

本地客户端用 Streamable HTTP 连接 `http://127.0.0.1:8791/mcp`。上线时先推送 `main` 并确认 Pages 发布了 `catalog.json`，再运行 `npx wrangler login` 和 `npm run mcp:deploy`。远程客户端使用部署结果中的 Worker 地址，路径为 `/mcp`。
