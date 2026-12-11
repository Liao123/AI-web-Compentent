<script setup lang="ts">
import { onMounted, ref } from 'vue';

const endpoint = 'https://charts.tiaobatu.online/api/mcp';
const setupGuide = new URL('mcp.txt', location.href).href;
const copyStatus = ref('');

onMounted(() => {
  if (location.hash === '#contribute') document.getElementById('contribute')?.scrollIntoView();
});

async function copyEndpoint() {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(endpoint);
    } else {
      const field = document.createElement("textarea");
      field.value = endpoint;
      document.body.append(field);
      try {
        field.select();
        if (!document.execCommand("copy")) throw new Error("Copy unavailable");
      } finally {
        field.remove();
      }
    }
    copyStatus.value = '地址已复制';
  } catch {
    copyStatus.value = '请选中地址手动复制';
  }
}
</script>

<template>
  <article class="ai-guide">
    <h2>Chart Reference MCP</h2>
    <p>在 AI 客户端里查图表特性的实现方法。</p>

    <section>
      <h3>怎么接入</h3>
      <p>在 AI 客户端添加远程 MCP，选择 <strong>Streamable HTTP</strong>，填入下面的地址。连接名称可填 <code>chart-reference</code>。</p>
      <div class="guide-endpoint">
        <code>{{ endpoint }}</code>
        <button type="button" @click="copyEndpoint">复制地址</button>
      </div>
      <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
      <a class="guide-link" :href="setupGuide">发给 AI 的接入说明</a>
    </section>

    <section>
      <h3>能做什么</h3>
      <dl class="guide-capabilities">
        <div><dt>搜索图表特性</dt><dd>按尖锥柱、图例翻页等特性查找案例。</dd></div>
        <div><dt>查看实现参考</dt><dd>获取案例缩略图、源码入口、案例类型和预览依赖版本，参考当前设计稿所需的部分。</dd></div>
      </dl>
      <p class="guide-example">接入后试一句「查一下尖锥柱怎么画」。</p>
    </section>
    <section id="contribute">
      <h3>投稿案例</h3>
      <p>欢迎分享能说明一个图表特性的案例，例如尖锥柱的两个侧面或可翻页的图例。请准备简洁的演示数据、特性说明、源码和来源。</p>
      <p>向站点维护者领取投稿令牌后，在 MCP 客户端为上面的地址配置 <code>Authorization: Bearer &lt;投稿令牌&gt;</code>，重新连接即可使用 <code>submit_case</code>。</p>
      <p class="guide-example">把案例代码交给 AI，然后说「用 chart-reference 投稿这个案例」。</p>
      <p>投稿时可以填写 npm 依赖的精确版本。系统自动准备预览环境，系统先在独立投稿分支构建；构建成功后才提交到 main 并发布。失败不会进入正式目录，MCP 会返回 Actions 日志链接，修复后可用相同案例 ID 重试。也可以通过 GitHub PR 投稿。</p>
      <a class="guide-link" href="https://github.com/Liao123/AI-web-Compentent#readme">查看案例格式并前往 GitHub</a>
    </section>
  </article>
</template>
