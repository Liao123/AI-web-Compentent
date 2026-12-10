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

构建时生成 `dist/catalog.json` 和 `dist/case-media/`。腾讯云由 Nginx 提供静态文件，由 `api/self-host.mjs` 提供 `/api/mcp`。客户端使用 Streamable HTTP 连接。`search_cases` 检索案例，`get_case` 返回案例详情和符合大小限制的 PNG 缩略图。

## 腾讯云自动发布与 MCP 投稿规划

1. GitHub Actions 监听 `main` 的 `push` 事件，构建后使用 `TENCENT_DEPLOY_KEY` 通过 SSH 发布站点和案例索引，并验证站点、索引和 MCP 查询。MCP 服务从同机站点读取新版索引。修改 MCP 服务程序时单独部署并重启 `chart-reference`。
2. 增加需要身份验证的 MCP 投稿工具。同事的 AI 准备案例文件和特性元数据，服务端校验后通过 GitHub API 从投稿分支创建 PR，返回审核链接。你审核合并后由同一条发布流程上线。
3. 构建时从案例元数据汇总筛选项和 `catalog.json`。已有维度里的新特性值随案例发布自动出现，新增筛选维度和同义词归并在审核时决定。删除案例也走 PR，发布后站点和 MCP 读取新版索引。

### 启用案例投稿

腾讯云配置有效的 HTTPS 后，将 `PUBLIC_ORIGIN` 设为站点的 HTTPS 地址，保留 `CATALOG_SITE` 指向同机的静态站。通过 `chart-reference` 的 systemd 环境配置设置 `MCP_SUBMISSION_TOKEN` 和 `MCP_GITHUB_TOKEN`。GitHub 凭据仅授权本仓库，授予 Contents 和 Pull requests 的读写权限。投稿者只需要在 MCP 客户端配置投稿令牌，通过 `Authorization: Bearer <令牌>` 连接 `/api/mcp`。

`submit_case` 接收案例元数据、`demo.js` 内容和可选的 `style.css` 内容。JavaScript 默认导出 `mount(host)` 并返回清理函数，可用 `import './style.css'` 引用样式。首版适用于无需额外资源文件的案例。工具返回草稿 PR 链接，审核通过并合并到 `main` 后自动发布。审核时检查源码与依赖，并确认新特性词是否需要与已有标签合并。
