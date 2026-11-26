// Validates data/gtavi.json. Usage: node tools/validate.mjs
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(new URL('../data/gtavi.json', import.meta.url)));
const errs = [], keys = new Set(); // in-game world coords, gtadb day tile extent
const X0 = -12032, X1 = 5120, Y0 = -10112, Y1 = 12032;
if (!Array.isArray(d.groups) || !Array.isArray(d.cats) || !Array.isArray(d.markers) || !Array.isArray(d.strings)) errs.push('bad top-level shape');
d.cats.forEach((c, i) => { if (!(c.g >= 0 && c.g < d.groups.length)) errs.push(`cat ${i} bad group`); if (!c.id || !c.name) errs.push(`cat ${i} missing id/name`); });
const counts = new Array(d.cats.length).fill(0);
for (const m of d.markers) {
  const [c, x, y, key, n, ds] = m;
  if (!(c >= 0 && c < d.cats.length)) errs.push(`${key}: bad cat`); else counts[c]++;
  if (!(x >= X0 && x <= X1 && y >= Y0 && y <= Y1)) errs.push(`${key}: outside map (${x},${y})`);
  if (keys.has(key)) errs.push(`${key}: duplicate key`); keys.add(key);
  if (n >= d.strings.length || ds >= d.strings.length) errs.push(`${key}: bad string index`);
}
d.cats.forEach((c, i) => { if (c.n !== counts[i]) errs.push(`cat ${c.id}: n=${c.n} but ${counts[i]} markers`); });
if (errs.length) { console.error(errs.slice(0, 50).join('\n')); console.error(errs.length + ' errors'); process.exit(1); }
console.log(`OK: ${d.markers.length} markers, ${d.cats.length} categories, ${d.groups.length} groups`);
