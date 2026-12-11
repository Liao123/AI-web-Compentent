# AI 图表案例库

供 AI 和开发者按单个图表特性查找实现方法的案例库。启动后可从顶部导航打开「Chart Reference MCP」 (`?page=ai-guide`)。预览站和命令行共用 `cases/` 下的 `meta.json`。

```sh
npm ci
npm run dev
npm run build
npm run search -- 滚动图例 总数联动
```

案例目录包含 `meta.json`、`demo.js`、可选的样式和说明。第一层目录是动态案例类型（例如 `echarts`、`css`、`threejs`、`svg`），不是固定枚举；新增类型只需使用新的安全目录名并声明对应运行依赖。`demo.js` 默认导出 `mount(host)`，挂载图表并返回清理函数。`meta.json` 记录标题、`id`、`path`、类型、标签、摘要、依赖版本和来源。站内预览可切换到源码。

跨项目查询使用 `$chart-example-search`。仓库中的 `skills/chart-example-search/` 是 Skill 源文件。移动仓库时同步更新用户级 Skill 里的检索脚本路径。

## 多版本预览

使用 Node.js 24 和 npm workspaces。`previews/` 下每个包定义一组精确的运行依赖，根目录 `package-lock.json` 锁定安装结果。案例在 `meta.json` 里通过 `previewProfile` 选择环境。

| 环境 | 依赖 |
| --- | --- |
| `css` | 浏览器原生 CSS / SVG |
| `echarts-5` | ECharts 5.6.0 |
| `echarts-6` | ECharts 6.0.0 |

案例源码继续从 `echarts` 或 `echarts/core` 导入。构建按案例所属环境解析依赖，未在环境中声明的 npm 包会导致构建失败。详情页通过 iframe 加载预览。站点和 MCP 的 `dependencies` 来自环境实际声明的版本。

投稿可填写 `dependencies`，例如 `{"echarts":"5.4.3"}`。系统根据依赖组合生成或复用 workspace，由 GitHub Actions 更新锁文件、安装依赖并检查构建。

## 只读 MCP

构建时生成 `dist/catalog.json` 和 `dist/case-media/`。腾讯云由 Nginx 提供静态文件，由 `api/self-host.mjs` 提供 `/api/mcp`。客户端使用 Streamable HTTP 连接。`search_cases` 检索案例，`get_case` 返回案例详情和符合大小限制的 PNG 缩略图。

## 腾讯云自动发布与 MCP 投稿规划

1. GitHub Actions 监听 `main` 的 `push` 事件，构建后使用 `TENCENT_DEPLOY_KEY` 通过 SSH 发布站点和案例索引，并验证站点、索引和 MCP 查询。MCP 服务从同机站点读取新版索引。修改 MCP 服务程序时单独部署并重启 `chart-reference`。
2. 增加需要身份验证的 MCP 投稿工具。同事的 AI 准备案例文件和特性元数据，服务端创建独立投稿分支并返回构建链接。GitHub Actions 队列串行处理投稿，构建通过后才推进到 main 并部署；失败保留分支和日志链接，允许同 ID 重试。推进前会比较已验证的 main 基线，发现并发外部更新则拒绝覆盖。
3. 构建时从案例元数据汇总筛选项和 `catalog.json`。已有维度里的新特性值随案例发布自动出现，新增筛选维度和同义词归并由维护者配置。删除案例也走 PR，发布后站点和 MCP 读取新版索引。

### 启用案例投稿

腾讯云配置有效的 HTTPS 后，将 `PUBLIC_ORIGIN` 设为站点的 HTTPS 地址，保留 `CATALOG_SITE` 指向同机的静态站。通过 `chart-reference` 的 systemd 环境配置设置 `MCP_SUBMISSION_TOKEN` 和 `MCP_GITHUB_TOKEN`。GitHub 凭据仅授权本仓库，授予 Contents 的读写权限。投稿者只需要在 MCP 客户端配置投稿令牌，通过 `Authorization: Bearer <令牌>` 连接 `/api/mcp`。

`submit_case` 接收案例元数据、`demo.js` 内容和可选的 `style.css` 内容。JavaScript 默认导出 `mount(host)` 并返回清理函数，可用 `import './style.css'` 引用样式。支持选择已收录的 `previewProfile`，省略时使用 `css` 或 `echarts-5`。适用于无需额外资源文件的案例。工具返回投稿分支和 Actions 日志链接。构建通过后才自动提交到 `main`，部署成功后可在网站和 MCP 查询；失败不会进入正式目录，修复后可使用相同 ID 重试。投稿者应先确认源码、依赖和标签。
