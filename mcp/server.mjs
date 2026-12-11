import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import { searchCatalog } from '../scripts/catalog.mjs';

import { canSubmit, submissionSchema, submitCase } from './submissions.mjs';

const text = value => ({ type: 'text', text: JSON.stringify(value) });
const readOnly = { readOnlyHint: true, openWorldHint: true };

function createServer(site, encodeImage, publicSite, submission) {
  const server = new McpServer({ name: 'ai-chart-catalog', version: '0.1.0' });
  async function loadEntries() {
    const response = await fetch(new URL('catalog.json', site), { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Catalog unavailable (HTTP ${response.status})`);
    return (await response.json()).entries;
  }

  server.registerTool('search_cases', {
    description: '按单个图表特性检索实现参考，例如尖锥柱或图例翻页。用 get_case 查看命中案例的图片和源码位置。',
    inputSchema: { feature: z.string().trim().min(1).max(100), limit: z.number().int().min(1).max(10).default(5) },
    annotations: readOnly,
  }, async ({ feature, limit }) => {
    const entries = await loadEntries();
    const matches = searchCatalog(entries, feature).slice(0, limit);
    return { content: [text(matches.map(({ id, title, summary, features, previewProfile, dependencies, detail }) => ({
      id, title, summary, features, previewProfile, dependencies, detailUrl: new URL(detail, publicSite).href,
    })))] };
  });

  server.registerTool('get_case', {
    description: '查看指定案例的缩略图、实现摘要和源码位置。仅参考当前设计稿所需的特性。',
    inputSchema: { id: z.string().min(1).max(100) },
    annotations: readOnly,
  }, async ({ id }) => {
    const entry = (await loadEntries()).find(item => item.id === id);
    if (!entry) return { isError: true, content: [text({ message: `未找到案例 ${id}` })] };
    const thumbnailUrl = entry.thumbnail ? new URL(entry.thumbnail, site).href : null;
    const content = [text({
      ...entry,
      detailUrl: new URL(entry.detail, publicSite).href,
      thumbnailUrl: entry.thumbnail ? new URL(entry.thumbnail, publicSite).href : null,
      sourceUrl: `https://github.com/Liao123/AI-web-Compentent/tree/main/cases/${entry.path}`,
    })];
    if (thumbnailUrl) {
      try {
        const image = await fetch(thumbnailUrl, { signal: AbortSignal.timeout(8000) });
        if (image.ok && image.headers.get('content-type')?.startsWith('image/png')) {
          const bytes = new Uint8Array(await image.arrayBuffer());
          if (bytes.length <= 512 * 1024) {
            content.push({ type: 'image', mimeType: 'image/png', data: encodeImage(bytes) });
          }
        }
      } catch {
        // The thumbnail URL remains available in the tool result.
      }
    }
    return { content };
  });
  if (submission) {
    server.registerTool('submit_case', {
      description: '提交单个图表特性案例，可声明 npm 依赖的精确版本；先在独立投稿分支构建，只有构建通过才进入正式目录。失败会保留投稿分支并返回 Actions 日志链接，可修复后用相同 ID 重试。demo.js 默认导出 mount(host)，可选样式通过 import "./style.css" 引用。',
      inputSchema: submissionSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    }, async input => {
      try {
        const result = await submitCase(input, submission.githubToken, await loadEntries());
        return { content: [text(result)] };
      } catch (error) {
        return { isError: true, content: [text({ message: error.message })] };
      }
    });
  }
  return server;
}

export async function handleMcp(request, site, endpointPath, encodeImage, publicSite = site, submission) {
  if (new URL(request.url).pathname !== endpointPath) return new Response('Not found', { status: 404 });
  const server = createServer(site, encodeImage, publicSite, canSubmit(request, submission) ? submission : undefined);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}
