// Procedurally generates the ORIGINAL illustrated base map (SVG) + region geometry.
// Nothing here is traced from or derived from game assets. Coordinates: 0..1000, origin top-left.
// Usage: node tools/art/generate.mjs <out.svg> <geo.json>
import { writeFileSync } from 'node:fs';

const [, , OUT_SVG = 'map.svg', OUT_GEO = 'geo.json'] = process.argv;

/* ---------- seeded randomness ---------- */
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = mulberry32(1919);
const rnd = (a, b) => a + (b - a) * R();
const pick = arr => arr[Math.floor(R() * arr.length)];
const f = n => Math.round(n * 100) / 100;

/* ---------- geometry helpers ---------- */
function displace(pts, closed = true, rough = 0.16, depth = 5) {
  const out = [];
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const seg = [a];
    (function sub(p, q, d) {
      if (d === 0) return;
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const nx = -(q[1] - p[1]) / (len || 1), ny = (q[0] - p[0]) / (len || 1);
      const off = (R() - 0.5) * len * rough;
      const m = [(p[0] + q[0]) / 2 + nx * off, (p[1] + q[1]) / 2 + ny * off];
      sub(p, m, d - 1); seg.push(m); sub(m, q, d - 1);
    })(a, b, depth);
    // the recursion pushes in-order only for the midpoint; rebuild properly:
    out.push(...orderSeg(a, b, seg));
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}
// midpoint recursion above pushes in correct in-order traversal already; keep helper for clarity
function orderSeg(a, b, seg) { return seg; }

function blob(cx, cy, rx, ry, rot = 0, rough = 0.35, n = 10) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, k = 1 + (R() - 0.5) * rough;
    const x = Math.cos(t) * rx * k, y = Math.sin(t) * ry * k;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return displace(pts, true, 0.25, 3);
}
const d = (pts, close = true) => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + (close ? 'Z' : '');
function smooth(pts) { // Catmull-Rom -> cubic bezier
  let s = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    s += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return s;
}
function inside(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function clipConvex(subject, clip) { // Sutherland–Hodgman
  let out = subject;
  for (let i = 0; i < clip.length; i++) {
    const A = clip[i], B = clip[(i + 1) % clip.length], inp = out; out = [];
    const side = p => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]);
    const X = (p, q) => { const sp = side(p), sq = side(q), t = sp / (sp - sq); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    for (let k = 0; k < inp.length; k++) {
      const P = inp[k], Q = inp[(k + 1) % inp.length];
      if (side(Q) >= 0) { if (side(P) < 0) out.push(X(P, Q)); out.push(Q); }
      else if (side(P) >= 0) out.push(X(P, Q));
    }
  }
  return out;
}

/* ---------- mainland ---------- */
const CONTROL = [
  [30,170],[60,140],[140,128],[240,135],[330,128],[420,122],[520,112],[620,105],[720,108],[790,118],
  [805,150],[818,210],[832,280],[850,350],[866,420],[884,490],[900,560],[912,620],[918,680],[914,740],[898,790],[872,830],[840,858],[805,872],
  [770,862],[740,840],[712,808],[690,770],[672,730],[650,690],[640,650],[628,610],[612,570],[598,532],[588,505],[572,488],[586,466],[570,430],[552,395],[530,360],[500,330],
  [462,300],[420,282],[370,270],[320,264],[270,258],[220,264],[170,258],[120,250],[80,238],[50,215],[32,195],
];
// keep the straight northern border straight (it's a land border, not coast)
const coast = [];
for (let i = 0; i < CONTROL.length; i++) {
  const a = CONTROL[i], b = CONTROL[(i + 1) % CONTROL.length];
  const border = a[1] < 125 && b[1] < 125 && i < 10;
  coast.push(a);
  if (!border) { const seg = displace([a, b], false, 0.22, 5); coast.push(...seg.slice(1, -1)); }
}
const LAND = coast;
const inLand = p => inside(p, LAND);

/* ---------- islands ---------- */
const islands = [];
// Keys arc
const keyCenters = [];
for (let i = 0; i < 22; i++) {
  const t = i / 21 + rnd(-0.008, 0.008), x = 815 - t * 350, y = 880 + Math.sin(t * Math.PI * 0.9) * 62 - t * 6;
  const nx = 815 - (t + 0.01) * 350, ny = 880 + Math.sin((t + 0.01) * Math.PI * 0.9) * 62 - (t + 0.01) * 6;
  const rot = Math.atan2(ny - y, nx - x);
  const len = rnd(5, 10) * (i < 5 ? 1.5 : 1) * (i === 2 || i === 9 ? 1.6 : 1);
  keyCenters.push([x, y]); islands.push({ pts: blob(x, y, len, rnd(2.6, 4.2) * (i === 2 || i === 9 ? 1.8 : 1), rot, 0.3, 12), kind: 'key' });
}
// barrier islands off the south-east coast (beach city strip)
[[930, 600, 4, 44, 0.1], [940, 690, 5, 40, 0.16], [934, 765, 4, 26, 0.35], [922, 530, 3, 24, 0.05]].forEach(([x, y, rx, ry, r]) => islands.push({ pts: blob(x, y, rx, ry, r, 0.15, 14), kind: 'barrier' }));
// bay islands near the city
[[897, 640, 6, 4], [902, 668, 5, 3], [895, 700, 7, 3.5]].forEach(([x, y, rx, ry]) => islands.push({ pts: blob(x + 12, y, rx, ry, 0.3, 0.3), kind: 'bay' }));
// gulf islands / sandbars (west coast) and ten-thousand-islands style clusters (south-west)
for (let i = 0; i < 22; i++) { const x = rnd(520, 600), y = rnd(400, 600); if (!inLand([x + 12, y]) && !inLand([x, y])) islands.push({ pts: blob(x, y, rnd(2, 7), rnd(1.5, 4), rnd(0, 3)), kind: 'gulf' }); }
for (let i = 0; i < 40; i++) { const x = rnd(640, 720), y = rnd(700, 860); if (!inLand([x, y]) && inLand([x + 18, y])) islands.push({ pts: blob(x - 4, y, rnd(1.5, 4), rnd(1, 3), rnd(0, 3)), kind: 'mangrove' }); }
// panhandle barrier islands
[[120, 268, 30, 2.5, 0.08], [220, 276, 38, 2.5, -0.04], [330, 280, 26, 2.4, 0.06]].forEach(([x, y, rx, ry, r]) => islands.push({ pts: blob(x, y, rx, ry, r, 0.12, 14), kind: 'barrier' }));
// a few lonely offshore islands
[[455, 470, 7, 5], [610, 905, 9, 4], [980, 860, 6, 4], [420, 360, 5, 3]].forEach(([x, y, rx, ry]) => islands.push({ pts: blob(x, y, rx, ry, rnd(0, 3)), kind: 'lone' }));

const ALL_LAND_D = d(LAND) + islands.map(i => d(i.pts)).join('');

/* ---------- regions (convex sectors clipped to land) ---------- */
// each region = list of convex pieces
const SECTORS = {
  'port-gellhorn': [[[0,0],[380,0],[380,320],[0,320]]],
  'mount-kalaga': [[[380,0],[1000,0],[1000,330],[520,345],[380,320]]],
  'ambrosia': [[[520,345],[1000,330],[1000,600],[800,600],[600,615]]],
  'grassrivers': [[[600,615],[800,600],[840,840],[700,1000],[560,1000]], [[840,840],[1000,830],[1000,1000],[700,1000]]],
  'vice-city': [[[800,600],[1000,598],[1000,830],[840,840]]],
};
// fix sector winding for the clipper (needs consistent orientation)
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const geo = {};
for (const [id, pieces] of Object.entries(SECTORS)) {
  geo[id] = pieces.map(sec => clipConvex(LAND, area(sec) < 0 ? [...sec].reverse() : sec)).filter(p => p.length > 2);
  if (id === 'vice-city') islands.filter(i => (i.kind === 'barrier' && i.pts[0][1] > 500 && i.pts[0][0] > 850) || i.kind === 'bay').forEach(i => geo[id].push(i.pts));
}
// keys: rounded hull around the arc
const keysHull = [];
for (let i = 0; i < keyCenters.length; i++) keysHull.push([keyCenters[i][0], keyCenters[i][1] - 16]);
for (let i = keyCenters.length - 1; i >= 0; i--) keysHull.push([keyCenters[i][0], keyCenters[i][1] + 16]);
geo['leonida-keys'] = [keysHull];
const simplify = (p, k = 3) => p.filter((_, i) => i % k === 0).map(q => [f(q[0]), f(q[1])]);
const GEO_OUT = Object.fromEntries(Object.entries(geo).map(([k, v]) => [k, v.map(p => simplify(p, p.length > 200 ? 4 : 1))]));

/* ---------- features ---------- */
const S = [];
const push = s => S.push(s);
const randIn = (sec, tries = 200) => { const s = pick(SECTORS[sec]); const xs = s.map(p => p[0]), ys = s.map(p => p[1]); for (let i = 0; i < tries; i++) { const p = [rnd(Math.min(...xs), Math.max(...xs)), rnd(Math.min(...ys), Math.max(...ys))]; if (inLand(p) && inside(p, s)) return p; } return null; };

// farmland (Ambrosia + south Mount Kalaga)
let fields = '';
const fieldCols = ['#a99c5c', '#8ea657', '#c1b075', '#6f9046', '#b8a25a', '#97b36a', '#d0c08a', '#7c9a4e'];
for (let i = 0; i < 2600; i++) {
  const p = randIn(R() < 0.75 ? 'ambrosia' : 'mount-kalaga'); if (!p) continue;
  if (Math.hypot(p[0] - 735, p[1] - 505) < 56) continue;
  const w = rnd(3, 9), h = rnd(3, 8), rot = rnd(-8, 8);
  fields += `<rect x="${f(p[0])}" y="${f(p[1])}" width="${f(w)}" height="${f(h)}" fill="${pick(fieldCols)}" transform="rotate(${f(rot)} ${f(p[0])} ${f(p[1])})"/>`;
}
// wetland pools (Grassrivers)
let pools = '';
for (let i = 0; i < 1800; i++) { const p = randIn('grassrivers'); if (!p) continue; pools += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rnd(0.6, 3.5))}" ry="${f(rnd(0.4, 1.8))}" transform="rotate(${f(rnd(-40, 40))} ${f(p[0])} ${f(p[1])})"/>`; }
// tree clumps (Port Gellhorn & Kalaga)
let trees = '';
for (let i = 0; i < 5000; i++) { const p = randIn(R() < 0.45 ? 'port-gellhorn' : 'mount-kalaga'); if (!p) continue; trees += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(rnd(0.8, 2.6))}"/>`; }

// lakes (big one + many small central lakes)
const lakes = [blob(735, 505, 48, 40, 0.2, 0.18, 16)];
for (let i = 0; i < 70; i++) { const p = randIn(R() < 0.7 ? 'ambrosia' : 'mount-kalaga'); if (p && Math.hypot(p[0] - 735, p[1] - 505) > 60) lakes.push(blob(p[0], p[1], rnd(1.5, 7), rnd(1.2, 5), rnd(0, 3), 0.4, 8)); }
// rivers
const rivers = [
  [[735, 545], [742, 600], [755, 650], [770, 700], [790, 760], [805, 820]],
  [[640, 250], [655, 300], [690, 360], [705, 420], [716, 470]],
  [[300, 150], [290, 190], [300, 230], [312, 262]],
  [[470, 160], [480, 210], [505, 260], [520, 310]],
  [[810, 330], [820, 360], [840, 380], [852, 400]],
];

// towns: [cx, cy, radius, rotation, density]
const towns = [
  { c: [872, 690], r: 70, rot: 8, main: true },      // big metro on the south-east coast
  { c: [937, 640], r: 40, rot: 6, beach: true },     // barrier-island beach city
  { c: [185, 225], r: 26, rot: -4 },                 // port town in the west
  { c: [800, 865], r: 14, rot: 30 },
  { c: [700, 595], r: 12, rot: 0 }, { c: [655, 410], r: 14, rot: 12 }, { c: [560, 205], r: 12, rot: -6 },
  { c: [820, 300], r: 15, rot: 4 }, { c: [860, 470], r: 18, rot: 9 }, { c: [640, 640], r: 12, rot: 3 }, { c: [420, 230], r: 10, rot: 0 },
];
let blocks = '', parks = '', arterials = '', urban = '', townClips = '';
const roofs = ['#8d9194', '#9a9ea1', '#7f8488', '#a7aaac', '#b3b4b0', '#868a8c', '#a39a8c', '#8f8678', '#b9a98f', '#7d8a8f'];
towns.forEach((t, ti) => {
  t.blob = blob(t.c[0], t.c[1], t.r, t.r * 0.92, t.rot * Math.PI / 180, 0.5, 14);
  townClips += `<clipPath id="town${ti}"><path d="${d(t.blob)}"/></clipPath>`;
  urban += `<path d="${d(t.blob)}"/>`;
  const sp = t.main ? 3.2 : 3.5, n = Math.ceil(t.r * 1.3 / sp);
  const rad = t.rot * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const lx = i * sp, ly = j * sp, x = t.c[0] + lx * cs - ly * sn, y = t.c[1] + lx * sn + ly * cs;
    if (!inside([x + sp / 2, y + sp / 2], t.blob)) continue;
    const onLand = inLand([x + sp / 2, y + sp / 2]) || islands.some(is => ['barrier', 'bay', 'key'].includes(is.kind) && inside([x + sp / 2, y + sp / 2], is.pts));
    if (!onLand) continue;
    const dist = Math.hypot(lx, ly) / t.r, core = t.main && dist < 0.3;
    const bw = sp * 0.84, tr = `transform="rotate(${t.rot} ${f(x)} ${f(y)})"`;
    if (R() < 0.07) { parks += `<rect x="${f(x)}" y="${f(y)}" width="${f(bw)}" height="${f(bw)}" ${tr}/>`; continue; }
    blocks += `<g ${tr}><rect x="${f(x)}" y="${f(y)}" width="${f(bw)}" height="${f(bw)}" fill="${core ? '#a9aaa6' : '#9fa294'}"/>`;
    const k = core ? 4 : 1 + Math.floor(R() * 4);
    for (let b = 0; b < k; b++) {
      const w = core ? rnd(0.7, 1.4) : rnd(0.6, 1.5), h = core ? rnd(0.7, 1.4) : rnd(0.6, 1.3);
      const bx = x + 0.15 + (b % 2) * bw / 2 + rnd(0, Math.max(0, bw / 2 - w - 0.2)), by = y + 0.15 + Math.floor(b / 2) * bw / 2 + rnd(0, Math.max(0, bw / 2 - h - 0.2));
      blocks += `<rect x="${f(bx)}" y="${f(by)}" width="${f(w)}" height="${f(h)}" fill="${core ? pick(['#e4e2da', '#cfd2d4', '#bfc6cc', '#f0eee6', '#9fb3c2']) : pick(roofs)}"/>`;
    }
    blocks += '</g>';
  }
  let art = '';
  for (let k = -n; k <= n; k += 4) {
    const L = t.r * 1.3;
    const a1 = [t.c[0] + k * sp * cs + L * sn, t.c[1] + k * sp * sn - L * cs], a2 = [t.c[0] + k * sp * cs - L * sn, t.c[1] + k * sp * sn + L * cs];
    const b1 = [t.c[0] - L * cs - k * sp * sn, t.c[1] - L * sn + k * sp * cs], b2 = [t.c[0] + L * cs - k * sp * sn, t.c[1] + L * sn + k * sp * cs];
    art += `<path d="${d([a1, a2], false)}"/><path d="${d([b1, b2], false)}"/>`;
  }
  arterials += `<g clip-path="url(#town${ti})">${art}</g>`;
});
const inTown = p => towns.some(t => inside(p, t.blob));

// organic secondary roads (random walks over land)
let lanes = '';
for (let i = 0; i < 150; i++) {
  let p = randIn(pick(['ambrosia', 'mount-kalaga', 'port-gellhorn', 'grassrivers', 'ambrosia', 'mount-kalaga'])); if (!p) continue;
  let ang = rnd(0, Math.PI * 2); const pts = [p];
  const steps = Math.floor(rnd(6, 22));
  for (let s = 0; s < steps; s++) {
    ang += rnd(-0.35, 0.35); const q = [p[0] + Math.cos(ang) * 6, p[1] + Math.sin(ang) * 6];
    if (!inLand(q) || inTown(q)) break; pts.push(q); p = q;
  }
  if (pts.length > 3) lanes += `<path d="${smooth(pts)}"/>`;
}

// highways
const highways = [
  [[34, 192], [120, 186], [200, 190], [300, 182], [380, 180], [470, 172], [560, 170], [680, 166], [785, 165]],
  [[785, 165], [800, 250], [825, 350], [850, 450], [872, 540], [884, 620], [888, 700], [876, 770], [858, 812]],
  [[600, 175], [640, 280], [690, 380], [760, 470], [810, 560], [860, 640]],
  [[520, 175], [545, 260], [580, 340], [610, 420], [632, 520], [652, 610], [690, 680], [780, 690], [875, 700]],
  [[60, 226], [140, 236], [230, 244], [330, 252], [430, 270], [500, 300]],
  [[858, 812], [835, 848], [812, 868]],
  [[650, 610], [700, 600], [790, 560], [884, 540]],
];
const keysRoad = [[812, 868], ...keyCenters];

// runways
const runway = (x, y, len, rot) => `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - len / 2}" y="${y - 1}" width="${len}" height="2" fill="#5b5f63"/><rect x="${x - len / 2}" y="${y + 3}" width="${len * 0.8}" height="1.6" fill="#5b5f63"/><path d="M${x - len / 2 + 2} ${y}H${x + len / 2 - 2}" stroke="#e9e9e9" stroke-width=".25" stroke-dasharray="1.5 1.5"/></g>`;
// docks
let docks = '';
for (let i = 0; i < 9; i++) docks += `<rect x="${f(902 + (i % 3) * 3)}" y="${f(712 + Math.floor(i / 3) * 4)}" width="2.2" height="3" fill="#6d7074"/>`;

/* ---------- assemble SVG ---------- */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" shape-rendering="geometricPrecision">
<!-- Isolative Map: original procedural illustration. Not derived from any game asset. -->
<defs>
  <linearGradient id="ocean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d3550"/><stop offset=".6" stop-color="#0b2c46"/><stop offset="1" stop-color="#082238"/></linearGradient>
  <filter id="waves" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
    <feTurbulence type="fractalNoise" baseFrequency=".008 .02" numOctaves="4" seed="4"/>
    <feColorMatrix values="0 0 0 0 .55  0 0 0 0 .8  0 0 0 0 .95  0 0 0 .16 -.04"/>
  </filter>
  <filter id="blur3" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="blur8" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="soft" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1200" height="1200"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="blur1"><feGaussianBlur stdDeviation="1"/></filter>
  <filter id="relief" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="6" seed="11" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="9" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="38"/></feDiffuseLighting>
    <feColorMatrix in="l" values=".33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 0 1"/>
  </filter>
  <filter id="mountains" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
    <feTurbulence type="turbulence" baseFrequency=".02" numOctaves="5" seed="3" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="22" lighting-color="#fff"><feDistantLight azimuth="225" elevation="30"/></feDiffuseLighting>
  </filter>
  <filter id="mottle" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" seed="7"/>
    <feColorMatrix values="0 0 0 0 .12  0 0 0 0 .22  0 0 0 0 .1  0 0 0 -1.4 .95"/>
  </filter>
  ${townClips}
  <clipPath id="land"><path d="${ALL_LAND_D}"/></clipPath>
  <clipPath id="mainland"><path d="${d(LAND)}"/></clipPath>
  ${Object.entries(SECTORS).map(([k, v]) => `<clipPath id="s-${k}"><path d="${v.map(x => d(x)).join('')}"/></clipPath>`).join('')}
  <radialGradient id="mk" cx=".62" cy=".2" r=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <mask id="mkmask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="url(#mk)"/></mask>
</defs>

<rect width="1000" height="1000" fill="url(#ocean)"/>
<rect width="1000" height="1000" filter="url(#waves)"/>
<g fill="none" stroke-linejoin="round">
  <path d="${ALL_LAND_D}" stroke="#145273" stroke-width="70" filter="url(#blur8)"/>
  <path d="${ALL_LAND_D}" stroke="#1f7f9c" stroke-width="26" filter="url(#blur3)"/>
  <path d="${ALL_LAND_D}" stroke="#46bdc4" stroke-width="7" filter="url(#blur1)" opacity=".9"/>
</g>

<g clip-path="url(#land)">
  <rect width="1000" height="1000" fill="#6c8a4b"/>
  <path d="${SECTORS['port-gellhorn'].map(x => d(x)).join('')}" fill="#4e7a40" filter="url(#soft)"/>
  <path d="${SECTORS['mount-kalaga'].map(x => d(x)).join('')}" fill="#527a42" filter="url(#soft)"/>
  <path d="${SECTORS['ambrosia'].map(x => d(x)).join('')}" fill="#8b9a57" filter="url(#soft)"/>
  <path d="${SECTORS['grassrivers'].map(x => d(x)).join('')}" fill="#7f8f58" filter="url(#soft)"/>
  <path d="${SECTORS['vice-city'].map(x => d(x)).join('')}" fill="#7d8c5c" filter="url(#soft)"/>
  <g opacity=".9">${fields}</g>
  <g fill="#3a7280" opacity=".75">${pools}</g>
  <g fill="#2f5a2c" opacity=".55">${trees}</g>
  <rect width="1000" height="1000" filter="url(#mottle)" opacity=".5"/>
  <rect width="1000" height="1000" filter="url(#relief)" style="mix-blend-mode:multiply" opacity=".55"/>
  <g mask="url(#mkmask)"><rect width="1000" height="1000" filter="url(#mountains)" style="mix-blend-mode:multiply" opacity=".75"/></g>
  <path d="${ALL_LAND_D}" fill="none" stroke="#e8d9a6" stroke-width="3.2"/>
  <g clip-path="url(#s-grassrivers)"><path d="${d(LAND)}" fill="none" stroke="#2f5a32" stroke-width="5" opacity=".9"/></g>
</g>

<g fill="#2a7f96" stroke="#7fd0d6" stroke-width=".5">${lakes.map(l => `<path d="${d(l)}"/>`).join('')}</g>
<g fill="none" stroke="#3a8aa0" stroke-linecap="round">${rivers.map((r, i) => `<path d="${smooth(r)}" stroke-width="${i === 0 ? 2 : 1.3}"/>`).join('')}</g>

<g fill="#c3c2bb" clip-path="url(#land)">${urban}</g>
<g fill="#5f8a4c">${parks}</g>
<g>${blocks}</g>
<g fill="none" stroke="#f4f1e8" stroke-width=".9" clip-path="url(#land)">${arterials}</g>
${docks}
${runway(808, 618, 16, -20)}${runway(200, 208, 10, 5)}${runway(760, 300, 8, 60)}

<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="#e7e1cf" stroke-width=".55" opacity=".85">${lanes}</g>
  <g stroke="#3b2c14" stroke-width="2.4" opacity=".55">${highways.map(h => `<path d="${smooth(h)}"/>`).join('')}<path d="${smooth(keysRoad)}"/></g>
  <g stroke="#f3c556" stroke-width="1.35">${highways.map(h => `<path d="${smooth(h)}"/>`).join('')}</g>
  <path d="${smooth(keysRoad)}" stroke="#f0e6c8" stroke-width="1.1"/>
  <g stroke="#f0e6c8" stroke-width="1">
    <path d="M884 640 L925 632"/><path d="M886 680 L935 690"/><path d="M880 740 L932 752"/>
  </g>
</g>
</svg>`;

writeFileSync(OUT_SVG, svg);
writeFileSync(OUT_GEO, JSON.stringify(GEO_OUT));
console.log('svg', (svg.length / 1e6).toFixed(2), 'MB; regions', Object.keys(GEO_OUT).join(','));
