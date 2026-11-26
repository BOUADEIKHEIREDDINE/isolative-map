// Validates data/*.json. Usage: node tools/validate.mjs
import { readFileSync } from 'node:fs';
const meta = JSON.parse(readFileSync(new URL('../data/meta.json', import.meta.url)));
const { items } = JSON.parse(readFileSync(new URL('../data/items.json', import.meta.url)));
const cats = new Set(meta.categories.map(c => c.id)), regions = new Set(meta.regions.map(r => r.id)), srcs = new Set(Object.keys(meta.sources));
const errs = [], ids = new Set();
for (const it of items) {
  const e = m => errs.push(`${it.id}: ${m}`);
  if (!/^[a-z0-9-]+$/.test(it.id)) e('bad id'); if (ids.has(it.id)) e('duplicate id'); ids.add(it.id);
  if (!cats.has(it.cat)) e('unknown cat ' + it.cat);
  if (it.region !== null && !regions.has(it.region)) e('unknown region ' + it.region);
  if (it.region && !['source', 'inferred'].includes(it.regionBasis)) e('region needs regionBasis');
  if (!srcs.has(it.source)) e('unknown source');
  if (!['reported', 'verified'].includes(it.status)) e('bad status');
  if (!it.title || !it.hint) e('missing title/hint');
  if (it.pos && !(it.pos.x >= 0 && it.pos.x <= 1000 && it.pos.y >= 0 && it.pos.y <= 1000)) e('pos out of range');
  if (it.precision !== (it.pos ? 'exact' : it.region ? 'region' : 'unplaced')) e('precision inconsistent');
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log(`OK — ${items.length} items, ${cats.size} categories`);
