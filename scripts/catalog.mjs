export const groups = {
  type: '类型', shape: '形状', style: '样式', interaction: '交互',
};

export function getFacets(entries) {
  return Object.fromEntries(Object.keys(groups).map(key => [key,
    [...new Set(entries.flatMap(entry => entry.features?.[key] ?? []))],
  ]));
}

export function searchCatalog(entries, query = '', filters = {}, prefer = []) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return entries.filter(entry => Object.entries(filters).every(([key, values]) =>
    !values.length || values.some(value => entry.features?.[key]?.includes(value)),
  )).map(entry => {
    const features = Object.values(entry.features ?? {}).flat();
    const fields = [entry.id, entry.title, entry.kind, ...entry.tags, entry.summary,
      ...features, ...(entry.aliases ?? [])].map(value => value.toLowerCase());
    const matches = terms.map(term => fields.filter(value => value.includes(term)).length);
    const score = matches.reduce((sum, count) => sum + count, 0)
      + prefer.filter(value => features.includes(value)).length;
    return { entry, score, matches };
  }).filter(result => result.matches.every(Boolean))
    .sort((a, b) => b.score - a.score).map(result => result.entry);
}
