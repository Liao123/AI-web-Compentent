# AI 图表案例库

供 AI 和开发者按单个图表特性查找实现方法的案例库。启动后可从顶部导航打开「AI 使用指南」 (`?page=ai-guide`)。预览站和命令行共用 `demos/` 下的 `meta.json`。

```sh
npm ci
npm run dev
npm run build
npm run search -- 滚动图例 总数联动
```

案例目录包含 `meta.json`、`demo.js`、可选的样式和说明。`demo.js` 默认导出 `mount(host)`，挂载图表并返回清理函数。`meta.json` 记录标题、`id`、`path`、类型、标签、摘要、依赖版本和来源。站内预览可切换到源码。

跨项目查询使用 `$chart-example-search`。仓库中的 `skills/chart-example-search/` 是 Skill 源文件。移动仓库时同步更新用户级 Skill 里的检索脚本路径。
