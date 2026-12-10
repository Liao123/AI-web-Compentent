<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import AiGuide from './AiGuide.vue';
import { getFacets, groups, searchCatalog } from '../scripts/catalog.mjs';

type Entry = { id: string; title: string; kind: string; tags: string[]; summary: string; version: string; source: string; path: string; previewProfile?: string };
type Preview = (host: HTMLElement, setStatus?: (message: string) => void) => () => void;
const metadata = import.meta.glob<Entry>('../demos/*/*/meta.json', { eager: true, import: 'default' });
const modules = import.meta.glob<Preview>('../demos/*/*/demo.js', { import: 'default' });
const sources = import.meta.glob<string>('../demos/*/*/{demo.js,*.css}', { query: '?raw', import: 'default' });
const profiles = import.meta.glob<{ dependencies: Record<string, string> }>('../previews/*/package.json', { eager: true, import: 'default' });
function runtimeLabel(entry: Entry) {
  const profile = entry.previewProfile ?? (entry.path.startsWith('css/') ? 'css' : 'echarts-5');
  const dependencies = profiles[`../previews/${profile}/package.json`]?.dependencies ?? {};
  return Object.entries(dependencies).map(([name, spec]) => `${name === 'echarts' ? 'ECharts' : name} ${spec.replace(/^npm:.*@/, '')}`).join(' · ') || entry.version;
}
const entries = Object.values(metadata);
const query = ref('');
const facets = getFacets(entries);
const filters = ref<Record<string, string[]>>({});
function toggle(key: string, value: string) {
  const current = filters.value[key]?.[0];
  const next = { ...filters.value, [key]: current === value ? [] : [value] };
  const rows = Object.keys(groups);
  const changedIndex = rows.indexOf(key);
  const upperFilters = Object.fromEntries(rows.slice(0, changedIndex + 1)
    .map(row => [row, next[row] ?? []]));
  const compatible = getFacets(searchCatalog(entries, '', upperFilters));
  for (const row of rows.slice(changedIndex + 1)) {
    if (next[row]?.length && !compatible[row].includes(next[row][0])) delete next[row];
  }
  filters.value = next;
  tab.value = '预览';
}
function reset() {
  filters.value = {};
  query.value = '';
}
const thumbnails = import.meta.glob<string>('../demos/*/*/thumbnail.png', { eager: true, import: 'default', query: '?url' });
const params = new URLSearchParams(location.search);
const capture = params.get('capture');
const embedded = params.get('preview');
const page = new URLSearchParams(location.search).get('page');
const showGuide = page === 'ai-guide';
const selected = ref<string | null>(capture || embedded || readDemoId());
const catalogHref = location.pathname;
const tab = ref('预览');
const host = ref<HTMLElement>();
const error = ref('');
const previewStatus = ref('');
const results = computed<Entry[]>(() => searchCatalog(entries, query.value, filters.value));
const active = computed(() => entries.find(entry => entry.id === selected.value));
const sourceFiles = ref<[string, string][]>([]);
const loadingSource = ref(false);
let catalogScroll = 0;

function readDemoId() {
  return new URLSearchParams(location.search).get('demo');
}

function demoHref(id: string) {
  return `?${new URLSearchParams({ demo: id })}`;
}

function intercept(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  event.preventDefault();
  return true;
}

async function syncLocation() {
  selected.value = readDemoId();
  tab.value = '预览';
  await nextTick();
  window.scrollTo(0, active.value ? 0 : catalogScroll);
}

function openDemo(event: MouseEvent, id: string) {
  if (!intercept(event)) return;
  catalogScroll = window.scrollY;
  history.pushState({ fromCatalog: true }, '', demoHref(id));
  void syncLocation();
}

function returnToCatalog(event: MouseEvent) {
  if (!intercept(event)) return;
  if (history.state?.fromCatalog) {
    history.back();
    return;
  }
  history.replaceState(null, '', catalogHref);
  void syncLocation();
}

const previousScrollRestoration = history.scrollRestoration;
onMounted(() => {
  if (capture || embedded) return;
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', syncLocation);
});
onUnmounted(() => {
  if (capture || embedded) return;
  history.scrollRestoration = previousScrollRestoration;
  window.removeEventListener('popstate', syncLocation);
});

watch([active, tab], async ([entry, mode], _, cleanup) => {
  let cancelled = false;
  let dispose: (() => void) | undefined;
  cleanup(() => { cancelled = true; dispose?.(); });
  error.value = '';
  previewStatus.value = '';
  sourceFiles.value = [];
  loadingSource.value = false;
  if (!entry) return;
  if (mode === '源码') {
    loadingSource.value = true;
    try {
      const files = Object.entries(sources).filter(([path]) => path.startsWith(`../demos/${entry.path}/`));
      const loaded = await Promise.all(files.map(async ([path, load]): Promise<[string, string]> => [path, await load()]));
      if (!cancelled) sourceFiles.value = loaded;
    } catch {
      if (!cancelled) error.value = '源码加载失败，请切换到预览后重试。';
    } finally {
      if (!cancelled) loadingSource.value = false;
    }
    return;
  }
  if (!capture && !embedded) return;
  if (entry.id === 'layered-texture-geo') previewStatus.value = '正在加载地图组件…';
  try {
    const mount = await modules[`../demos/${entry.path}/demo.js`]();
    await nextTick();
    if (!cancelled && host.value) dispose = mount(host.value, message => {
      if (!cancelled) previewStatus.value = message;
    });
  } catch {
    if (!cancelled) {
      previewStatus.value = '';
      error.value = '预览加载失败，请重新选择案例。';
    }
  }
}, { immediate: true, flush: 'post' });
</script>

<template>
  <main v-if="capture || embedded" :class="embedded ? 'embedded-preview' : 'capture'"><div v-if="active" ref="host" class="preview"></div><p v-if="previewStatus" class="embedded-status" role="status">{{ previewStatus }}</p><p v-if="error" class="embedded-status" role="alert">{{ error }}</p></main>
  <main v-else>
    <header>
      <div class="site-header">
        <h1><a :href="catalogHref">AI 图表案例库</a></h1>
        <nav aria-label="主导航">
          <a :href="catalogHref" :aria-current="!showGuide && !active ? 'page' : undefined">案例目录</a>
          <a href="?page=ai-guide" :aria-current="showGuide ? 'page' : undefined">Chart Reference MCP</a>
          <a href="?page=ai-guide#contribute">投稿案例</a>
        </nav>
      </div>
    </header>
    <AiGuide v-if="showGuide" />
    <template v-else>
    <section v-if="!active" class="catalog-filters" aria-label="按特性筛选">
      <div class="filter-toolbar">
        <input v-model="query" type="search" aria-label="搜索案例" placeholder="搜索案例或特性，例如三角柱状">
        <button type="button" class="reset" @click="reset">清空条件</button>
      </div>
      <div v-for="(label, key) in groups" :key="key" class="filter-row" role="group" :aria-label="label">
        <span class="filter-label">{{ label }}</span>
        <div class="filter-options">
          <button v-for="value in facets[key]" :key="value" type="button" :aria-pressed="filters[key]?.includes(value) ?? false" @click="toggle(key, value)">
            {{ value }}
          </button>
        </div>
      </div>
    </section>
    <section v-if="!active" class="results" aria-label="案例目录">
      <h2 class="results-title">案例目录 <small>{{ results.length }} 个</small></h2>
      <div class="case-grid">
        <a v-for="entry in results" :key="entry.id" class="case-card" :href="demoHref(entry.id)" @click="openDemo($event, entry.id)">
          <img v-if="thumbnails[`../demos/${entry.path}/thumbnail.png`]" :src="thumbnails[`../demos/${entry.path}/thumbnail.png`]" alt="" loading="lazy" width="640" height="400">
          <span v-else class="case-placeholder">暂无缩略图</span>
          <strong>{{ entry.title }}</strong>
          <span class="case-tags">{{ entry.tags.slice(0, 3).join(' · ') }}</span>
        </a>
      </div>
      <p v-if="!results.length" role="status">没有找到匹配的案例。</p>
    </section>
    <div v-else class="workspace case-detail" :class="{ 'case-detail-map': active?.id === 'layered-texture-geo' }">
      <a class="back" :href="catalogHref" @click="returnToCatalog">← 返回案例目录</a>
      <article v-if="active">
        <div class="details"><div class="meta">{{ runtimeLabel(active) }}</div><h2>{{ active.title }}</h2><p class="summary">{{ active.summary }}</p><div class="tags"><span v-for="tag in active.tags" :key="tag">{{ tag }}</span></div></div>
        <div class="tabs" aria-label="案例内容"><button v-for="mode in ['预览', '源码']" :key="mode" :aria-pressed="tab === mode" @click="tab = mode">{{ mode }}</button></div>
        <div v-if="tab === '预览'" style="position: relative">
          <iframe :key="active.id" class="preview preview-frame" :title="active.title" :src="`?preview=${encodeURIComponent(active.id)}`"></iframe>
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
        <p v-if="loadingSource" role="status">正在加载源码…</p>
        <div v-if="tab === '源码' && sourceFiles.length" class="source"><section v-for="[path, code] in sourceFiles" :key="path"><h3>{{ path.split('/').at(-1) }}</h3><pre><code>{{ code }}</code></pre></section></div>
        <footer>{{ active.source }}</footer>
      </article>
    </div>
    </template>
  </main>
</template>
