import { glob, readFile } from 'node:fs/promises';
import { getFacets } from './catalog.mjs';

export function catalogPlugin() {
  return {
    name: 'chart-catalog',
    async generateBundle() {
      const files = [];
      for await (const file of glob('demos/*/*/meta.json')) files.push(file);
      const entries = [];
      for (const file of files.sort()) {
        const entry = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
        const directory = new URL(`../demos/${entry.path}/`, import.meta.url);
        let thumbnail = null;
        try {
          const source = await readFile(new URL('thumbnail.png', directory));
          thumbnail = `case-media/${entry.id}.png`;
          this.emitFile({ type: 'asset', fileName: thumbnail, source });
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
        entries.push({ ...entry, thumbnail, detail: `?demo=${encodeURIComponent(entry.id)}` });
      }
      this.emitFile({ type: 'asset', fileName: 'catalog.json', source: JSON.stringify({ entries, facets: getFacets(entries) }) });
    },
  };
}
