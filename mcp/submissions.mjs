import { randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { groups } from '../scripts/catalog.mjs';

const label = z.string().trim().min(1).max(100);
const labels = z.array(label).max(12);
const features = z.object(Object.fromEntries(Object.keys(groups).map(key => [key, labels.optional()]))).strict()
  .refine(value => Object.values(value).some(items => items?.length), '至少填写一项图表特性');

export const submissionSchema = z.object({
  id: z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.enum(['echarts', 'css']),
  title: label,
  summary: z.string().trim().min(1).max(500),
  version: label,
  source: z.string().trim().min(1).max(500),
  tags: labels,
  features,
  aliases: labels.optional(),
  javascript: z.string().min(1).max(100_000),
  css: z.string().max(50_000).optional(),
}).strict();

export function canSubmit(request, config) {
  if (!config?.githubToken || !config?.submissionToken || new URL(request.url).protocol !== 'https:') return false;
  const supplied = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${config.submissionToken}`);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function submitCase(input, githubToken, entries, fetcher = fetch) {
  const { id, category, javascript, css, ...info } = submissionSchema.parse(input);
  if (entries.some(entry => entry.id === id)) throw new Error('案例 ID 已存在，请换一个。');
  const path = `${category}/${id}`;
  const metadata = { ...info, id, path, kind: category === 'echarts' ? 'ECharts' : 'CSS' };
  const files = { 'meta.json': JSON.stringify(metadata, null, 2) + '\n', 'demo.js': javascript };
  if (css) files['style.css'] = css;
  const branch = `case-submissions/${id}-${randomUUID()}`;
  const api = 'https://api.github.com/repos/Liao123/AI-web-Compentent';

  async function call(endpoint, method = 'GET', body) {
    const response = await fetcher(`${api}${endpoint}`, {
      method,
      headers: { Authorization: `Bearer ${githubToken}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`GitHub 请求失败（${method} ${endpoint}，HTTP ${response.status}）`);
    if (response.status !== 204) return response.json();
  }

  const base = await call('/git/ref/heads/main');
  const commit = await call(`/git/commits/${base.object.sha}`);
  const existing = await call(`/git/trees/${commit.tree.sha}?recursive=1`);
  if (existing.truncated) throw new Error('无法完整检查案例目录。');
  if (existing.tree.some(entry => /^demos\/[^/]+\/[^/]+$/.test(entry.path) && entry.path.endsWith(`/${id}`))) {
    throw new Error('案例 ID 已存在，请换一个。');
  }
  const tree = await call('/git/trees', 'POST', {
    base_tree: commit.tree.sha,
    tree: Object.entries(files).map(([name, content]) => ({ path: `demos/${path}/${name}`, mode: '100644', type: 'blob', content })),
  });
  const proposed = await call('/git/commits', 'POST', {
    message: `Add chart case ${id}`, tree: tree.sha, parents: [base.object.sha],
  });
  await call('/git/refs', 'POST', { ref: `refs/heads/${branch}`, sha: proposed.sha });
  try {
    const pull = await call('/pulls', 'POST', {
      title: `新增图表案例 ${id}`, head: branch, base: 'main', draft: true,
      body: `通过 Chart Reference MCP 投稿。请审核 \`demos/${path}/\` 下的案例元数据与源码。`,
    });
    return { id, pullRequestUrl: pull.html_url };
  } catch (error) {
    // A lost response may mean GitHub created the PR. Preserve its branch for review.
    throw new Error(`${error.message}。投稿分支 ${branch} 已保留，可在 GitHub 检查 PR 状态。`);
  }
}
