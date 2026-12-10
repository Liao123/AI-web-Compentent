import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function previewProfile(entry) {
  return entry.previewProfile ?? (entry.path.startsWith('css/') ? 'css' : 'echarts-5');
}

export function previewDependencies(manifest) {
  return Object.fromEntries(Object.entries(manifest.dependencies ?? {}).map(([name, spec]) => [name, spec.replace(/^npm:.*@/, '')]));
}

export function previewResolver() {
  return {
    name: 'case-preview-dependencies',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!importer || !/^(?:@[^/]+\/)?[\w-]+(?:\/|$)/.test(source)) return;
      const match = importer.replaceAll('\\', '/').match(/\/demos\/([^/]+\/[^/]+)\//);
      if (!match) return;
      const metadata = new URL(`../demos/${match[1]}/meta.json`, import.meta.url);
      if (!existsSync(metadata)) return;
      const profile = previewProfile(JSON.parse(readFileSync(metadata, 'utf8').replace(/^\uFEFF/, '')));
      const manifest = new URL(`../previews/${profile}/package.json`, import.meta.url);
      const dependency = source.split('/').slice(0, source.startsWith('@') ? 2 : 1).join('/');
      if (!Object.hasOwn(JSON.parse(readFileSync(manifest, 'utf8')).dependencies, dependency)) {
        this.error(`${match[1]}: ${dependency} is not declared in preview profile ${profile}`);
      }
      return this.resolve(source, fileURLToPath(manifest), { skipSelf: true });
    },
  };
}
