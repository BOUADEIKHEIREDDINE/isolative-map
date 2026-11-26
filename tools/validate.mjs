// Validates data/gtavi.json. Usage: node tools/validate.mjs
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(new URL('../data/gtavi.json', import.meta.url)));
const cal = JSON.parse(readFileSync(new URL('../data/calibration.json', import.meta.url)));
const errs = [], keys = new Set(), W = 5374, H = 7500;
if (!Array.isArray(d.groups) || !Array.isArray(d.cats) || !Array.isArray(d.markers) || !Array.isArray(d.strings)) errs.push('bad top-level shape');
d.cats.forEach((c, i) => { if (!(c.g >= 0 && c.g < d.groups.length)) errs.push(`cat ${i} bad group`); if (!c.id || !c.name) errs.push(`cat ${i} missing id/name`); });
const counts = new Array(d.cats.length).fill(0);
for (const m of d.markers) {
  const [c, x, y, key, n, ds] = m;
  if (!(c >= 0 && c < d.cats.length)) errs.push(`${key}: bad cat`); else counts[c]++;
  if (!(x >= 0 && x <= W && y >= 0 && y <= H)) errs.push(`${key}: outside map (${x},${y})`);
  if (keys.has(key)) errs.push(`${key}: duplicate key`); keys.add(key);
  if (n >= d.strings.length || ds >= d.strings.length) errs.push(`${key}: bad string index`);
}
d.cats.forEach((c, i) => { if (c.n !== counts[i]) errs.push(`cat ${c.id}: n=${c.n} but ${counts[i]} markers`); });
for (const k of ['s', 't', 'ox', 'oy', 'k', 'cropX', 'cropY']) if (typeof cal[k] !== 'number') errs.push('calibration missing ' + k);
if (errs.length) { console.error(errs.slice(0, 50).join('\n')); console.error(errs.length + ' errors'); process.exit(1); }
console.log(`OK: ${d.markers.length} markers, ${d.cats.length} categories, ${d.groups.length} groups`);
