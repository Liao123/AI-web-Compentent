import { access, readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getFacets, searchCatalog } from './catalog.mjs';

const root = new URL('../cases/', import.meta.url);
const files = (await readdir(root, { recursive: true })).filter(path => path.endsWith('meta.json')).sort();
const catalog = await Promise.all(files.map(async path => {
  const file = new URL(path.replaceAll('\\', '/'), root);
  const metadata = JSON.parse(await readFile(file, 'utf8'));
  const directory = fileURLToPath(new URL('.', file));
  const thumbnail = fileURLToPath(new URL('thumbnail.png', file));
  const thumbnailPath = await access(thumbnail).then(() => thumbnail, () => null);
  return { ...metadata, directory, thumbnailPath };
}));
const filters = {};
const terms = [];
const prefer = [];
const facets = getFacets(catalog);
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('--prefer=')) {
    prefer.push(...arg.slice(9).split(','));
  } else if (arg.startsWith('--') && arg !== '--facets') {
    const [key, values] = arg.slice(2).split('=');
    if (!Object.hasOwn(facets, key) || !values) throw new Error(`Invalid filter: ${arg}`);
    filters[key] = [...(filters[key] ?? []), ...values.split(',')];
  } else if (arg !== '--facets') {
    terms.push(arg);
  }
}
const result = process.argv.includes('--facets') ? facets : searchCatalog(catalog, terms.join(' '), filters, prefer);
console.log(JSON.stringify(result, null, 2));