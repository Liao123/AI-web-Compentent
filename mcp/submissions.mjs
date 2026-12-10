import { timingSafeEqual } from 'node:crypto';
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
  previewProfile: label.optional().describe("预览环境。省略时使用 css 或 echarts-5，可参考同类案例返回的 previewProfile。"),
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
  const { id, category, javascript, css, previewProfile = category === 'css' ? 'css' : 'echarts-5', ...info } = submissionSchema.parse(input);
  if (entries.some(entry => entry.id === id)) throw new Error('案例 ID 已存在，请换一个。');
  const matchingProfile = entries.find(entry => entry.previewProfile === previewProfile && entry.path.startsWith(`${category}/`));
  const defaultProfile = category === 'css' ? 'css' : 'echarts-5';
  if (!matchingProfile && previewProfile !== defaultProfile) throw new Error('当前目录没有该类型对应的预览环境。');
  const path = `${category}/${id}`;
  const metadata = { ...info, id, path, previewProfile, kind: category === 'echarts' ? 'ECharts' : 'CSS' };
  const files = { 'meta.json': JSON.stringify(metadata, null, 2) + '\n', 'demo.js': javascript };
  if (css) files['style.css'] = css;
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
  // A concurrent push must never be overwritten.
  await call('/git/refs/heads/main', 'PATCH', { sha: proposed.sha, force: false });
  return {
    id,
    commitUrl: `https://github.com/Liao123/AI-web-Compentent/commit/${proposed.sha}`,
    status: 'committed',
  };
}
