<template>
  <article class="ai-guide project-intro">
    <h2>项目介绍</h2>
    <p>AI 图表案例库收录可独立参考的图表特性，例如尖锥柱绘制、图例翻页和地图点阵贴图。做新图表时，可以先找对应的实现方法，再按当前设计稿调整布局、样式和数据。</p>
    <section>
      <h3>怎么使用</h3>
      <dl class="guide-capabilities">
        <div><dt>案例目录</dt><dd>按类型、形状、样式和交互筛选，打开案例查看预览和源码。</dd></div>
        <div><dt>Chart Reference MCP</dt><dd>在 AI 客户端按特性搜索案例，获取缩略图、详情链接和源码入口。<a class="guide-link" href="?page=ai-guide">查看接入方式</a></dd></div>
      </dl>
    </section>
    <section>
      <h3>本地运行</h3>
      <p>克隆仓库后，在项目根目录使用 Node.js 22 或更新版本运行以下命令。</p>
      <pre><code>npm ci
npm run dev</code></pre>
      <p>案例放在 <code>demos/</code>。每个案例用 <code>meta.json</code> 描述特性，用 <code>demo.js</code> 提供演示，缩略图保存为 <code>thumbnail.png</code>。</p>
    </section>
    <section>
      <h3>部署到线上</h3>
      <ol>
        <li><strong>GitHub Pages 发布网站。</strong> 在仓库的 Settings → Pages 中将 Source 设为 GitHub Actions。推送到 <code>main</code> 后，仓库里的工作流会安装依赖、运行 <code>npm run build</code> 并发布 <code>dist/</code>，其中包含案例索引 <code>catalog.json</code> 和缩略图。</li>
        <li><strong>Vercel 部署 MCP。</strong> 导入同一个 GitHub 仓库，根目录选仓库根目录，应用预设选 Vite。部署完成后，用生产域名加 <code>/api/mcp</code> 作为 Streamable HTTP 地址。部署自己的副本时，将 Vercel 环境变量 <code>CATALOG_SITE</code> 设为自己的 GitHub Pages 站点根地址，末尾保留斜杠。</li>
      </ol>
      <p>新增或修改案例后，随 <code>main</code> 构建发布的索引会自动更新。MCP 查询时读取这份索引。</p>
    </section>
    <a class="guide-link" href="https://github.com/Liao123/AI-web-Compentent">查看 GitHub 仓库</a>
  </article>
</template>

<style scoped>
pre { padding: 14px; border: 1px solid var(--border); border-radius: 6px; background: #f5f7fa; overflow: auto; }
ol { padding-left: 22px; }
li + li { margin-top: 12px; }
</style>
