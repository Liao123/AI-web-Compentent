import { previewDependencies, previewProfile } from './preview-profiles.mjs';
import { glob, readFile } from 'node:fs/promises';
import { getFacets } from './catalog.mjs';

export function catalogPlugin() {
  return {
    name: 'chart-catalog',
    async generateBundle() {
      const files = [];
      for await (const file of glob('cases/*/*/meta.json')) files.push(file);
      const entries = [];
      const ids = new Set();
      for (const file of files.sort()) {
        const entry = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
        if (ids.has(entry.id)) this.error(`Duplicate case ID: ${entry.id}`);
        ids.add(entry.id);
        const directory = new URL(`../cases/${entry.path}/`, import.meta.url);
        let thumbnail = null;
        try {
          const source = await readFile(new URL('thumbnail.png', directory));
          thumbnail = `case-media/${entry.id}.png`;
          this.emitFile({ type: 'asset', fileName: thumbnail, source });
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
        const profile = previewProfile(entry);
        const manifest = JSON.parse(await readFile(new URL(`../previews/${profile}/package.json`, import.meta.url), 'utf8'));
        entries.push({ ...entry, previewProfile: profile, dependencies: previewDependencies(manifest), thumbnail, detail: `?demo=${encodeURIComponent(entry.id)}` });
      }
      this.emitFile({ type: 'asset', fileName: 'catalog.json', source: JSON.stringify({ entries, facets: getFacets(entries) }) });
    },
  };
}
