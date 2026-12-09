<script setup lang="ts">
import { ref } from 'vue';

const catalogUrl = new URL(location.pathname, location.origin).href;
const prompt = `请按我附上的设计稿实现图表。先判断哪些部分可以直接完成，再找出需要参考实现的单个特性。
AI 图表案例库 ${catalogUrl}
1. 每次查一个需要解决的特性。例如已经会写柱状图，只需要解决尖锥柱的形状时，就搜「尖锥柱」或「三角柱状」。
2. 用缩略图或预览确认该特性符合需求，只阅读实现该特性的源码。例如查看 renderItem 如何计算锥尖和底边的顶点，以及如何绘制各个面。
3. 将这个绘制方法应用到当前项目，图表布局、比例、颜色、坐标轴和数据按当前设计稿与项目要求实现。`
const mcpGuide = new URL('mcp.txt', catalogUrl).href;
const copyStatus = ref('');

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(prompt);
    copyStatus.value = '提示词已复制';
  } catch {
    copyStatus.value = '无法自动复制，请选中下方文字手动复制';
  }
}
</script>

<template>
  <article class="ai-guide">
    <h2>AI 使用指南</h2>
    <p>让 AI 在遇到具体实现难点时，按单个特性查案例。比如柱状图已经会写，只差锥形柱体，就看案例如何计算顶点和绘制各个面，再把这个方法应用到当前设计稿。</p>

    <section>
      <h3>接入 Chart Reference MCP</h3>
      <p>把<a :href="mcpGuide">纯文本接入说明</a>发给 AI，让它按客户端支持的方式配置。配置名称可以用 <code>chart-reference</code>，连接方式选 Streamable HTTP。</p>
      <pre class="guide-prompt"><code>https://ai-chart-catalog-mcp.charts-demo.workers.dev/mcp</code></pre>
      <p>接入后可以直接说「用 Chart Reference MCP 查一下尖锥柱怎么画」。</p>
    </section>
    <section>
      <div class="guide-section-heading">
        <h3>让能访问网页的 AI 查找特性</h3>
        <button type="button" @click="copyPrompt">复制提示词</button>
      </div>
      <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
      <pre class="guide-prompt">{{ prompt }}</pre>
      <p>如果 AI 无法访问本机的 localhost 地址，可以给它可访问的站点地址，或直接提供筛选结果截图、案例源码和设计稿。</p>
    </section>

    <section>
      <h3>让有本地项目权限的 AI 查找特性</h3>
      <p>已安装 <code>chart-example-search</code> Skill 时，可以在开发任务里指定它。也可以让 AI 在案例库目录执行以下命令。</p>
      <pre class="guide-prompt"><code>npm run search -- --facets
npm run search -- 尖锥柱</code></pre>
      <p><code>--facets</code> 列出可选特性。先用单个特性搜索，候选太多时可以加上类型筛选。结果中的 <code>thumbnailPath</code> 用于查看缩略图，<code>directory</code> 指向源码目录。</p>
    </section>
  </article>
</template>
