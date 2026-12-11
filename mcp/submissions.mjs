import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { groups } from '../scripts/catalog.mjs';

const label = z.string().trim().min(1).max(100);
const labels = z.array(label).max(12);
const features = z.object(Object.fromEntries(Object.keys(groups).map(key => [key, labels.optional()]))).strict()
  .refine(value => Object.values(value).some(items => items?.length), '至少填写一项图表特性');

export const submissionSchema = z.object({
  id: z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.string().trim().min(1).max(40).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).describe('案例类型目录，例如 echarts、css、threejs、svg、mapbox。'),
  title: label,
  summary: z.string().trim().min(1).max(500),
  version: label,
  previewProfile: label.optional().describe("预览环境。省略时使用 css 或 echarts-5，可参考同类案例返回的 previewProfile。"),
  dependencies: z.record(z.string().regex(/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/), z.string().max(60).regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)).refine(value => Object.keys(value).length <= 12).optional().describe("npm 依赖与精确版本，例如 { echarts: '5.4.3' }"),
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
  const { id, category, javascript, css, previewProfile: requestedProfile, dependencies, ...info } = submissionSchema.parse(input);
  if (entries.some(entry => entry.id === id)) throw new Error('案例 ID 已存在，请换一个。');
  if (category !== 'css' && !dependencies && !requestedProfile) throw new Error('新类型案例请声明 dependencies 或 previewProfile。');
  const defaultProfile = category === 'css' ? 'css' : 'echarts-5';
  let previewProfile = requestedProfile ?? defaultProfile;
  let manifest;
  if (dependencies) {
    if (requestedProfile) throw new Error('dependencies 和 previewProfile 请只填一项。');
    const sorted = Object.fromEntries(Object.entries(dependencies).sort(([a], [b]) => a.localeCompare(b, 'en')));
    if (category === 'echarts' && !Object.hasOwn(sorted, 'echarts')) throw new Error('请填写 echarts 的精确版本。');
    const signature = JSON.stringify(sorted);
    previewProfile = `${category}-${createHash('sha256').update(signature).digest('hex').slice(0, 20)}`;
    manifest = { name: `@chart-reference/${previewProfile}`, version: '1.0.0', private: true, dependencies: sorted };
  } else if (previewProfile !== defaultProfile && !entries.some(entry => entry.previewProfile === previewProfile && entry.path.startsWith(`${category}/`))) {
    throw new Error('当前目录没有该类型对应的预览环境。');
  }
  const path = `${category}/${id}`;
  const metadata = { ...info, id, path, previewProfile, kind: category === 'echarts' ? 'ECharts' : category.toUpperCase() };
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
  if (existing.tree.some(entry => /^cases\/[^/]+\/[^/]+$/.test(entry.path) && entry.path.endsWith(`/${id}`))) {
    throw new Error('案例 ID 已存在，请换一个。');
  }
  const changes = Object.entries(files).map(([name, content]) => ({ path: `cases/${path}/${name}`, mode: '100644', type: 'blob', content }));
  const manifestPath = `previews/${previewProfile}/package.json`;
  if (manifest && !existing.tree.some(entry => entry.path === manifestPath)) {
    changes.push({ path: manifestPath, mode: '100644', type: 'blob', content: JSON.stringify(manifest, null, 2) + '\n' });
  }
  const tree = await call('/git/trees', 'POST', {
    base_tree: commit.tree.sha,
    tree: changes,
  });
  const proposed = await call('/git/commits', 'POST', {
    message: `Add chart case ${id}`, tree: tree.sha, parents: [base.object.sha],
  });
  const branch = `case-submissions/${id}-${proposed.sha.slice(0, 12)}`;
  await call('/git/refs', 'POST', { ref: `refs/heads/${branch}`, sha: proposed.sha });
  return {
    id,
    commitUrl: `https://github.com/Liao123/AI-web-Compentent/commit/${proposed.sha}`,
    status: 'building',
    message: '案例尚未进入正式目录。GitHub Actions 构建成功后才会自动发布；失败时检查 workflowUrl 中的构建日志，修复后可使用相同 ID 重新投稿。',
    branchUrl: `https://github.com/Liao123/AI-web-Compentent/tree/${encodeURIComponent(branch)}`,
    workflowUrl: `https://github.com/Liao123/AI-web-Compentent/actions/workflows/tencent.yml?query=branch%3A${encodeURIComponent(branch)}`,
  };
}
