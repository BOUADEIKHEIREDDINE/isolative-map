/* Isolative Map — unofficial GTA VI interactive map. Original code, MIT licensed.
   Map tiles: gtadb.org and contributors (CC BY 4.0). Location data: GTAVIMap (jeanropke), reused per its author's terms. */
(() => {
'use strict';

const CONFIG = { repo: 'BOUADEIKHEIREDDINE/isolative-map', storeKey: 'imap.v2', nativeZoom: 6 };
/* Coordinates are in-game world X/Y. gtadb tiles: world is 32768 units wide, centred on 0, 1024 px at zoom 0. */
const CRS = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
const BOUNDS = [[-10112, -12032], [12032, 5120]];      // extent of the tile set
const LAND = [[-8700, -10100], [9800, 3200]];          // initial view
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = () => innerWidth <= 900;

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const toLL = (x, y) => L.latLng(y, x);
const fromLL = ll => ({ x: ll.lng, y: ll.lat });
const fmt = n => n.toLocaleString('en-US');
const issueURL = (title, body, labels = 'correction') =>
  `https://github.com/${CONFIG.repo}/issues/new?labels=${encodeURIComponent(labels)}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const ICONS = {
  card: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm6 4l-3 5h6zm-4 9h8v2H8z',
  eye: 'M12 5c5 0 9 4 10 7-1 3-5 7-10 7S3 15 2 12c1-3 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  meteor: 'M3 3l9 6-1 1zm4 0l8 7-1 1zm-4 4l7 5-1 1zM15 10a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
  scan: 'M3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  ramp: 'M2 20L20 8v12zM16 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  safe: 'M4 3h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-1v1h-3v-1H8v1H5v-1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm8 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  skull: 'M12 2c5 0 8 3.5 8 8 0 3-1.5 5-3 6v3h-3v-2h-1v2h-2v-2h-1v2H7v-3c-1.5-1-3-3-3-6 0-4.5 3-8 8-8zM9 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  flag: 'M5 2h2v20H5zm3 1h11l-3 4.5L19 12H8z',
  lotus: 'M12 4c2 3 2 6 0 10-2-4-2-7 0-10zm-7 5c3 0 5 2 6 6-3 0-5-2-6-6zm14 0c-1 4-3 6-6 6 1-4 3-6 6-6zM3 17h18v2H3z',
  ball: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 2.1A8 8 0 0 0 4.1 11H8a10 10 0 0 1 3-6.9zm2 0V11h6.9A8 8 0 0 0 13 4.1zM4.1 13A8 8 0 0 0 11 19.9V13zm8.9 0v6.9A8 8 0 0 0 19.9 13z',
  style: 'M12 2c4 0 7 3 7 7 0 3-2 5-3 6v6H8v-6c-1-1-3-3-3-6 0-4 3-7 7-7zm-2 15v2h4v-2z',
  food: 'M7 2h2v7a2 2 0 0 1-1 1.7V22H6V10.7A2 2 0 0 1 5 9V2h1v6h1zm9 0c2 0 3 2.5 3 6s-1 4-2 4.5V22h-2V2z',
  shop: 'M4 4h16l1 5a3 3 0 0 1-3 3 3 3 0 0 1-3-2 3 3 0 0 1-3 2 3 3 0 0 1-3-2 3 3 0 0 1-3 2 3 3 0 0 1-3-3zm1 9.5a4.9 4.9 0 0 0 1 .4V21h12v-7.1a4.9 4.9 0 0 0 1-.4V22H5z',
  car: 'M5 11l2-5h10l2 5h1a1 1 0 0 1 1 1v5h-2v2h-3v-2H8v2H5v-2H3v-5a1 1 0 0 1 1-1zm3-3l-1 3h10l-1-3zM6 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm12 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  pin: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  camera: 'M9 4h6l1.5 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.5zm3 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  check: 'M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5z',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k] || ICONS.pin}"/></svg>`;
const PATHS = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, new Path2D(v)]));

/* ---------- state ---------- */
const defaults = { collected: {}, cats: null, open: {}, status: 'all', sort: 'cat', mk: 1, custom: [], style: 'day', minimap: true };
let S;
try { S = Object.assign({}, defaults, JSON.parse(localStorage.getItem(CONFIG.storeKey) || '{}')); } catch { S = { ...defaults }; }
const save = () => { try { localStorage.setItem(CONFIG.storeKey, JSON.stringify(S)); } catch {} };

/* ---------- data ---------- */
let D, G = [], C = [], M = [], BYKEY = new Map();
let map, mini, miniRect, layer, selMarker, customLayer;
let openKey = null, visibleList = [];
const splash = (pct, txt) => { const b = $('#splash-bar'); if (b) b.style.width = pct + '%'; if (txt) $('#splash-count').textContent = txt; };

async function load() {
  splash(15);
  const [d, lm] = await Promise.all(['data/gtavi.json', 'data/landmarks.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error('Failed to load ' + u); return r.json(); })));
  D = d; G = d.groups; C = d.cats;
  splash(55, fmt(d.markers.length) + ' locations');
  M = d.markers.map((m, i) => {
    const c = C[m[0]];
    const o = { i, c: m[0], x: m[1], y: m[2], key: m[3], name: m[4] >= 0 ? d.strings[m[4]] : c.name, desc: m[5] >= 0 ? d.strings[m[5]] : (c.note || ''), z: m[6] };
    o.named = m[4] >= 0;
    BYKEY.set(o.key, o);
    return o;
  });
  addLandmarks(lm);
  GUIDES = await fetch('data/guides.json?v=14').then(r => r.ok ? r.json() : null).catch(() => null);
  C.forEach((c, i) => { c.i = i; c.group = G[c.g]; c.markers = []; });
  M.forEach(m => C[m.c].markers.push(m));
  buildDetailIndex();
  if (!S.cats || typeof S.cats !== 'object') S.cats = defaultCats();
  for (const c of C) if (!(c.id in S.cats)) S.cats[c.id] = !!c.group.on;
}
/* ---------- gtadb landmarks (CC BY 4.0) ---------- */
const LM_TYPES = [['hotel', 'Hotels'], ['residential', 'Residential'], ['retail', 'Shops & retail'], ['restaurant', 'Restaurants'], ['leisure', 'Leisure'],
  ['transportation', 'Transport'], ['government', 'Government'], ['public', 'Public buildings'], ['office', 'Offices'], ['industrial', 'Industrial'],
  ['utilities', 'Utilities'], ['events', 'Events & venues'], ['landmark', 'Famous landmarks'], ['natural', 'Nature'], ['construction', 'Construction']];
const LM_STATUS = { enterable: 'enterable', unconfirmed: 'unconfirmed', demolished: 'demolished in game', closed: 'closed', reused: 'reused design', mirrored: 'mirrored', construction: 'under construction' };
function addLandmarks(lm) {
  if (!lm || !Array.isArray(lm.landmarks)) return;
  const gi = G.push({ id: 'landmarks', name: 'Landmarks', color: '#e879f9', icon: 'pin', on: 0, lm: 1 }) - 1;
  const catIdx = {};
  const catFor = t => { if (!(t in catIdx)) { catIdx[t] = C.push({ id: 'lm_' + t, g: gi, name: (LM_TYPES.find(x => x[0] === t) || [t, 'Other landmarks'])[1], collectible: false, n: 0, note: '' }) - 1; } return catIdx[t]; };
  for (const [id, x, y, title, area, real, tags] of lm.landmarks) {
    const type = (tags.find(t => LM_TYPES.some(x => x[0] === t)) || 'other');
    const ci = catFor(type); C[ci].n++;
    const nm = title === 'Unnamed landmark' ? (area ? `${C[ci].name.replace(/s$/, '')} · ${area.split(',')[0]}` : C[ci].name.replace(/s$/, '')) : title;
    const o = { i: M.length, c: ci, x, y, key: 'gtadb_' + id, name: nm, desc: real ? 'Real-world counterpart: ' + real : '', z: 0, named: true,
      area, real, status: tags.filter(t => t in LM_STATUS).map(t => LM_STATUS[t]), lid: id };
    M.push(o); BYKEY.set(o.key, o);
  }
}
/* ---------- category guides (data/guides.json) ---------- */
let GUIDES = null;
function guideBlock(m) {
  if (!GUIDES) return '';
  const c = C[m.c], g = GUIDES.cats[c.id] || GUIDES.groups[c.group.veh ? 'veh' : c.group.id]; if (!g) return '';
  const src = (g.src || []).map(k => GUIDES.src[k]).filter(Boolean);
  return `<h4 class="dsec">Guide</h4><div class="guide"><p>${esc(g.p)}</p>
    ${g.tips && g.tips.length ? `<ul>${g.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${g.warn ? `<p class="warn">⚠ ${esc(g.warn)}</p>` : ''}
    ${src.length ? `<div class="gsrc">Community sources: ${src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(n)}</a>`).join(' · ')}</div>` : ''}</div>`;
}

/* ---------- computed details for every site ---------- */
// Everything here is derived from the two datasets (positions, gtadb landmark names/areas), so it holds for every marker.
const GRID = 500; let LMG = new Map(), MG = new Map();
function gridAdd(g, o) { const k = Math.floor(o.x / GRID) + ',' + Math.floor(o.y / GRID); (g.get(k) || g.set(k, []).get(k)).push(o); }
function gridNear(g, m, r, test) {   // all items within r metres, nearest first
  const R = Math.ceil(r / GRID), cx = Math.floor(m.x / GRID), cy = Math.floor(m.y / GRID), out = [];
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const o of g.get((cx + i) + ',' + (cy + j)) || []) {
    if (o === m || (test && !test(o))) continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d <= r) out.push({ o, d });
  }
  return out.sort((a, b) => a.d - b.d);
}
function buildDetailIndex() {
  LMG = new Map(); MG = new Map();
  const freq = {}; for (const m of M) if (m.lid) freq[m.name] = (freq[m.name] || 0) + 1;
  for (const m of M) { if (m.lid) { m.unique = freq[m.name] <= 2 && !/^Unnamed|·/.test(m.name); gridAdd(LMG, m); } gridAdd(MG, m); }
  for (const m of M) m.where = m.lid ? (m.area || '') : areaOf(m);
}
function areaOf(m) {   // weighted vote of the closest gtadb landmarks that carry an area name
  const near = gridNear(LMG, m, 1500, o => o.area).slice(0, 7); if (!near.length) return '';
  const score = {}; for (const { o, d } of near) score[o.area] = (score[o.area] || 0) + 1 / (60 + d);
  return Object.entries(score).sort((a, b) => b[1] - a[1])[0][0];
}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const dirTo = (from, to) => COMPASS[Math.round(((Math.atan2(to.x - from.x, to.y - from.y) * 180 / Math.PI) + 360) % 360 / 45) % 8];
const dist = d => d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km';
const SERVICES = [['gas_stations', '⛽', 'Gas'], ['native_world_atms', '💵', 'ATM'], ['native_pay_n_spray', '🎨', "Pay 'n' Spray"], ['native_mod_shops', '🔧', 'Mod shop'],
  ['native_gun_stores', '🔫', 'Gun store'], ['native_region_pawn_shops', '💍', 'Pawn shop'], ['garages', '🅿️', 'Garage']];
function nearestIn(catId, m, skipDone) {
  const c = C.find(x => x.id === catId); if (!c) return null; let best = null, bd = Infinity;
  for (const o of c.markers) { if (o === m || (skipDone && isDone(o))) continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; best = o; } }
  return best && { o: best, d: bd };
}
const jump = (o, label) => `<button type="button" class="link" data-jump="${esc(o.key)}">${label}</button>`;
function detailsBlock(m) {
  const c = C[m.c], rows = [];
  if (m.where) rows.push(['Area', esc(m.where)]);
  const lm = gridNear(LMG, m, 900, o => o.unique)[0];
  if (lm && lm.o !== m) rows.push(['Near', `${lm.d < 25 ? 'At ' : dist(lm.d) + ' ' + dirTo(lm.o, m) + ' of '}${jump(lm.o, esc(lm.o.name))}${lm.o.real ? `<small class="sub">Based on ${esc(lm.o.real.split(',')[0])}</small>` : ''}`]);
  if (m.z) rows.push(['Elevation', m.z < -1 ? `Underwater, about ${Math.round(-m.z)} m deep` : `${Math.round(m.z)} m above sea level`]);
  if (c.markers.length > 1) {
    const other = nearestIn(c.id, m, c.collectible);
    if (other) rows.push([c.collectible ? 'Next in set' : 'Closest other', `${jump(other.o, esc(other.o.name))} <small class="sub">${dist(other.d)} ${dirTo(m, other.o)}${c.collectible ? ' · not yet collected' : ''}</small>`]);
    if (c.group.veh) rows.push(['Spawns', `1 of ${fmt(c.n)} places this vehicle can appear`]);
  }
  const near = gridNear(MG, m, 250, o => o.c !== m.c && !C[o.c].group.veh && !C[o.c].group.lm), cnt = {};
  for (const { o } of near) { const n = C[o.c].name; cnt[n] = (cnt[n] || 0) + 1; }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) rows.push(['Within 250 m', top.map(([n, k]) => `${k > 1 ? k + ' × ' : ''}${esc(n)}`).join(' · ')]);
  const svc = SERVICES.map(([id, ic, lab]) => { const r = nearestIn(id, m); return r && r.d > 0 && r.d < 3000 ? `${jump(r.o, ic + ' ' + lab)} <small class="sub">${dist(r.d)}</small>` : ''; }).filter(Boolean);
  if (svc.length) rows.push(['Closest services', `<span class="svc">${svc.join('')}</span>`]);
  return rows.length ? `<h4 class="dsec">About this spot</h4><dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : '';
}
const defaultCats = () => Object.fromEntries(C.map(c => [c.id, !!c.group.on]));
const isDone = m => !!S.collected[m.key];
function passes(m) {
  if (!S.cats[C[m.c].id]) return false;
  if (S.status === 'todo' && isDone(m)) return false;
  if (S.status === 'done' && !isDone(m)) return false;
  return true;
}

/* ---------- canvas marker layer (fast: 15k markers) ---------- */
const sprites = new Map();
function sprite(color, icon, r, done, hot) {
  const dpr = devicePixelRatio || 1, key = [color, icon, r, done, hot, dpr].join('|');
  let s = sprites.get(key); if (s) return s;
  const pad = 4, size = (r + pad) * 2, cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil(size * dpr);
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const cx = size / 2;
  x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = r > 8 ? 6 : 3; x.shadowOffsetY = r > 8 ? 2 : 1;
  x.beginPath(); x.arc(cx, cx, r, 0, Math.PI * 2);
  x.fillStyle = done ? '#5b6670' : color; x.fill();
  x.shadowColor = 'transparent';
  x.lineWidth = r > 8 ? 2.2 : 1.4; x.strokeStyle = hot ? '#ffffff' : (r > 8 ? '#ffffff' : 'rgba(7,18,27,.9)'); x.stroke();
  if (r > 8) {
    const g = done ? 'check' : icon, sc = (r * 1.15) / 24;
    x.save(); x.translate(cx - 12 * sc, cx - 12 * sc); x.scale(sc, sc); x.fillStyle = done ? '#4fe39a' : '#07121b'; x.fill(PATHS[g] || PATHS.pin); x.restore();
  }
  s = { cv, size }; sprites.set(key, s); return s;
}
const MarkerLayer = L.Layer.extend({
  onAdd(m) {
    this._map = m; this._list = []; this._hot = null;
    this._c = L.DomUtil.create('canvas', 'mk-canvas');
    m.getPane('mk').appendChild(this._c);
    this._ctx = this._c.getContext('2d');
    m.on('moveend resize viewreset', this._reset, this);
    m.on('zoomstart', () => this._c.classList.add('fading'));
    m.on('zoomend', () => { this._reset(); requestAnimationFrame(() => this._c.classList.remove('fading')); });
    this._reset();
  },
  onRemove(m) { this._c.remove(); m.off('moveend resize viewreset', this._reset, this); },
  setData(list) { this._list = list; this._reset(); },
  setHot(mk) { if (this._hot !== mk) { this._hot = mk; this._draw(); } },
  _reset() {
    const m = this._map, size = m.getSize(), pad = 0.35, dpr = devicePixelRatio || 1;
    const tl = m.containerPointToLayerPoint([-size.x * pad, -size.y * pad]).round();
    this._w = Math.round(size.x * (1 + 2 * pad)); this._h = Math.round(size.y * (1 + 2 * pad));
    this._c.width = this._w * dpr; this._c.height = this._h * dpr;
    this._c.style.width = this._w + 'px'; this._c.style.height = this._h + 'px';
    L.DomUtil.setPosition(this._c, tl); this._tl = tl; this._dpr = dpr;
    this._draw();
  },
  radius() { const z = this._map.getZoom(); return (z < 1.75 ? 3 : z < 2.75 ? 4.5 : z < 3.75 ? 9 : 12) * S.mk; },
  _draw() {
    const m = this._map, ctx = this._ctx, dpr = this._dpr; if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this._w, this._h);
    const z = m.getZoom(), k = Math.pow(2, z), po = m.getPixelOrigin(), ox = po.x + this._tl.x, oy = po.y + this._tl.y;
    const r = this.radius(), cell = 28, grid = new Map(); this._grid = grid; this._cell = cell; this._r = r;
    const W = this._w, H = this._h;
    // draw undone first, then done on top? -> draw done first so todo stays visible
    const list = this._list, order = [];
    for (const mk of list) { const sx = (mk.x / 32 + 512) * k - ox, sy = (512 - mk.y / 32) * k - oy; if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue; mk._sx = sx; mk._sy = sy; order.push(mk); }
    order.sort((a, b) => (isDone(b) - isDone(a)) || (b.y - a.y));
    for (const mk of order) {
      const c = C[mk.c], sp = sprite(c.group.color, c.group.icon, r, isDone(mk), mk === this._hot);
      ctx.drawImage(sp.cv, mk._sx - sp.size / 2, mk._sy - sp.size / 2, sp.size, sp.size);
      const k = Math.floor(mk._sx / cell) + ',' + Math.floor(mk._sy / cell);
      (grid.get(k) || grid.set(k, []).get(k)).push(mk);
    }
    if (this._hot && order.includes(this._hot)) {
      const h = this._hot, c = C[h.c], sp = sprite(c.group.color, c.group.icon, r * 1.25, isDone(h), true);
      ctx.drawImage(sp.cv, h._sx - sp.size / 2, h._sy - sp.size / 2, sp.size, sp.size);
    }
    this._drawn = order.length;
  },
  hit(containerPt) {
    if (!this._grid) return null;
    const lp = this._map.containerPointToLayerPoint(containerPt), x = lp.x - this._tl.x, y = lp.y - this._tl.y;
    const cx = Math.floor(x / this._cell), cy = Math.floor(y / this._cell), R = Math.max(this._r + 4, 9);
    let best = null, bd = R * R;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const mk of this._grid.get((cx + i) + ',' + (cy + j)) || []) { const d = (mk._sx - x) ** 2 + (mk._sy - y) ** 2; if (d <= bd) { bd = d; best = mk; } }
    }
    return best;
  },
});

/* ---------- map ---------- */
function initMap() {
  map = L.map('map', { crs: CRS, minZoom: 0, maxZoom: 7, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 80,
    maxBounds: L.latLngBounds(BOUNDS).pad(0.15), maxBoundsViscosity: 0.85, zoomControl: false, attributionControl: true });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('').addAttribution('<a href="https://map.gtadb.org" target="_blank" rel="noopener">GTA VI Map Tiles</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>) gtadb.org &amp; contributors · Landmarks: <a href="https://map.gtadb.org" target="_blank" rel="noopener">gtadb.org</a> (CC BY 4.0) · Data: <a href="https://jeanropke.github.io/GTAVIMap/" target="_blank" rel="noopener">GTAVIMap</a> · <a href="#" data-about>Unofficial fan site</a>');
  L.tileLayer('tiles/{z}/{z},{y},{x}.jpg', { minZoom: 0, maxZoom: 8, maxNativeZoom: CONFIG.nativeZoom, noWrap: true, bounds: BOUNDS, tileSize: 256, keepBuffer: 3 }).addTo(map);
  map.createPane('mk').style.zIndex = 450;
  map.getPane('mk').style.pointerEvents = 'none';
  layer = new MarkerLayer().addTo(map);
  customLayer = L.layerGroup().addTo(map);
  map.fitBounds(LAND, { animate: false });
  applyStyle();

  const tip = $('#tip');
  map.on('mousemove', e => {
    $('#hud-coords').textContent = `X ${e.latlng.lng.toFixed(0)} · Y ${e.latlng.lat.toFixed(0)}`;
    const h = layer.hit(e.containerPoint);
    layer.setHot(h);
    $('#map').classList.toggle('pointer', !!h);
    if (h) {
      const c = C[h.c];
      tip.innerHTML = `<span class="tdot" style="background:${c.group.color}"></span><b>${esc(h.name)}</b>${h.named ? `<small>${esc(c.name)}</small>` : ''}${isDone(h) ? '<em>✔ collected</em>' : ''}`;
      tip.hidden = false;
      const r = $('#map').getBoundingClientRect(), tw = tip.offsetWidth;
      tip.style.left = Math.min(e.containerPoint.x + 16, r.width - tw - 8) + 'px'; const below = e.containerPoint.y < tip.offsetHeight + 24; tip.classList.toggle('below', below); tip.style.top = (below ? e.containerPoint.y + 18 : e.containerPoint.y - 12) + 'px';
    } else tip.hidden = true;
  });
  map.on('mouseout', () => { tip.hidden = true; layer.setHot(null); });
  map.on('click', e => { const h = layer.hit(e.containerPoint); if (h) { openMarker(h.key, false); } else if (!MOBILE()) { /* keep drawer */ } closeSidebar(); });
  map.on('contextmenu', e => {
    const h = layer.hit(e.containerPoint);
    if (h) { toggleCollected(h.key, { clientX: e.originalEvent.clientX, clientY: e.originalEvent.clientY }); return; }
    addCustomDialog(fromLL(e.latlng));
  });
  map.on('zoomend', () => { $('#hud-zoom').textContent = 'zoom ' + (Math.round(map.getZoom() * 100) / 100); });
  map.on('moveend', () => { syncMini(); renderResults(); });
  map.on('move', syncMini);
  document.addEventListener('click', e => { if (e.target.matches('[data-about]')) { e.preventDefault(); aboutDialog(); } });
}
function applyStyle() { const c = $('#map').classList; ['day', 'dusk', 'night', 'vintage', 'mono'].forEach(s => c.toggle('style-' + s, S.style === s)); }

/* ---------- minimap ---------- */
function initMinimap() {
  if (!S.minimap || MOBILE()) { $('#minimap-wrap').hidden = !S.minimap; return; }
  mini = L.map('minimap', { crs: CRS, zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, zoomSnap: 0, minZoom: -6 });
  L.imageOverlay('tiles/overview.webp', [[-10240, -12288], [12288, 5120]]).addTo(mini);
  mini.fitBounds(LAND, { animate: false });
  miniRect = L.rectangle(map.getBounds(), { className: 'mini-view', interactive: false }).addTo(mini);
  mini.on('click', e => map.flyTo(e.latlng, Math.max(map.getZoom(), 2.5), { duration: REDUCED ? 0 : .8 }));
  syncMini();
}
function syncMini() { if (miniRect) miniRect.setBounds(map.getBounds()); }

/* ---------- sidebar: categories ---------- */
function groupStats(gi) {
  let n = 0, done = 0, on = 0, cats = 0;
  for (const c of C) if (c.g === gi) { cats++; n += c.n; if (S.cats[c.id]) on++; if (c.collectible || true) done += c.markers.reduce((a, m) => a + isDone(m), 0); }
  return { n, done, on, cats };
}
function renderCategories() {
  const el = $('#categories'), q = norm($('#cat-filter').value.trim());
  const frag = document.createDocumentFragment();
  const section = (title) => { const h = document.createElement('div'); h.className = 'section-title'; h.textContent = title; frag.append(h); };
  let vehHeader = false;
  const order = G.map((g, gi) => gi).sort((a, b) => (!!G[a].veh - !!G[b].veh) || (!!G[b].lm - !!G[a].lm) || a - b);
  order.forEach(gi => { const g = G[gi];
    const cats = C.filter(c => c.g === gi && (!q || norm(c.name).includes(q) || norm(g.name).includes(q))).sort((a, b) => b.n - a.n);
    if (!cats.length) return;
    if (g.veh && !vehHeader) { section('Vehicle spawns by class'); vehHeader = true; }
    const st = groupStats(gi), expanded = q ? true : !!S.open[g.id];
    const box = document.createElement('div'); box.className = 'grp' + (expanded ? ' open' : '') + (st.on ? '' : ' off');
    const allOn = st.on === st.cats, someOn = st.on > 0 && !allOn;
    box.innerHTML = `<div class="grp-head" tabindex="0" role="button" aria-expanded="${expanded}">
        <button class="grp-tog ${allOn ? 'on' : someOn ? 'some' : ''}" title="Toggle the whole group" aria-label="Toggle ${esc(g.name)}"></button>
        <span class="dot" style="background:${g.color}">${svg(g.icon)}</span>
        <span class="gname">${esc(g.name)}</span>
        <span class="count">${st.done ? fmt(st.done) + '/' : ''}${fmt(st.n)}</span>
        <span class="chev">›</span>
        <span class="bar"><i style="width:${st.n ? st.done / st.n * 100 : 0}%;background:${g.color}"></i></span>
      </div><div class="grp-body"></div>`;
    const body = box.querySelector('.grp-body');
    if (expanded) for (const c of cats) {
      const done = c.markers.reduce((a, m) => a + isDone(m), 0);
      const d = document.createElement('div');
      d.className = 'cat' + (S.cats[c.id] ? '' : ' off'); d.tabIndex = 0; d.setAttribute('role', 'switch'); d.setAttribute('aria-checked', !!S.cats[c.id]);
      d.innerHTML = `<span class="cbox"></span><span class="name">${esc(c.name)}</span>
        <button class="only" title="Show only this category">only</button>
        <span class="count">${done ? done + '/' : ''}${c.n}${c.size && c.size !== c.n ? ` <span title="Set size">· ${c.size}</span>` : ''}</span>`;
      const toggle = () => { S.cats[c.id] = !S.cats[c.id]; save(); refresh(); };
      d.addEventListener('click', e => { if (e.target.classList.contains('only')) { for (const k in S.cats) S.cats[k] = k === c.id; save(); refresh(); fitCats([c]); return; } toggle(); });
      d.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
      body.append(d);
    }
    const head = box.querySelector('.grp-head');
    head.addEventListener('click', e => {
      if (e.target.classList.contains('grp-tog')) { const val = !allOn; C.forEach(c => { if (c.g === gi) S.cats[c.id] = val; }); save(); refresh(); return; }
      S.open[g.id] = !S.open[g.id]; save(); renderCategories();
    });
    head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.open[g.id] = !S.open[g.id]; save(); renderCategories(); } });
    frag.append(box);
  });
  el.replaceChildren(frag);
}
function fitCats(cats) {
  const pts = cats.flatMap(c => c.markers).map(m => toLL(m.x, m.y)); if (!pts.length) return;
  map.flyToBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 5.5, duration: REDUCED ? 0 : 1 });
}

/* ---------- sidebar: in-view list ---------- */
function renderResults() {
  const ul = $('#results'); if (!map) return;
  const b = map.getBounds(), inView = visibleList.filter(m => b.contains(toLL(m.x, m.y)));
  $('#result-count').textContent = `(${fmt(inView.length)})`;
  const CAP = 250;
  const sorted = inView.sort(S.sort === 'az' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => (C[a.c].name.localeCompare(C[b.c].name)) || a.name.localeCompare(b.name)).slice(0, CAP);
  const frag = document.createDocumentFragment();
  if (!sorted.length) { const li = document.createElement('li'); li.className = 'hdr'; li.textContent = visibleList.length ? 'Nothing in view. Pan or zoom out.' : 'No categories selected.'; frag.append(li); }
  let last = null;
  for (const m of sorted) {
    const c = C[m.c];
    if (S.sort === 'cat' && c.name !== last) { const h = document.createElement('li'); h.className = 'hdr'; h.textContent = c.name; frag.append(h); last = c.name; }
    const li = document.createElement('li');
    li.className = (isDone(m) ? 'done ' : '') + (openKey === m.key ? 'sel' : '');
    li.innerHTML = `<input type="checkbox" class="tick" ${isDone(m) ? 'checked' : ''} aria-label="Collected">
      <span class="ico" style="background:${c.group.color}">${svg(c.group.icon)}</span>
      <span class="txt"><span class="t">${esc(m.name)}</span>${(() => { const t = m.desc && m.desc !== c.note ? m.desc : (m.where ? '📍 ' + m.where : m.desc); return t ? `<span class="s">${esc(t.slice(0, 90))}${t.length > 90 ? '…' : ''}</span>` : ''; })()}</span>`;
    li.querySelector('input').addEventListener('click', e => { e.stopPropagation(); toggleCollected(m.key, e); });
    li.addEventListener('click', () => openMarker(m.key));
    li.addEventListener('mouseenter', () => layer.setHot(m));
    li.addEventListener('mouseleave', () => layer.setHot(null));
    frag.append(li);
  }
  if (inView.length > CAP) { const li = document.createElement('li'); li.className = 'hdr'; li.textContent = `+ ${fmt(inView.length - CAP)} more. Zoom in to narrow down.`; frag.append(li); }
  ul.replaceChildren(frag);
}

/* ---------- progress ---------- */
function renderProgress() {
  const coll = C.filter(c => c.collectible).flatMap(c => c.markers);
  const done = coll.filter(isDone).length, pct = coll.length ? Math.round(done / coll.length * 1000) / 10 : 0;
  $('#ring').style.strokeDashoffset = 94.25 * (1 - pct / 100);
  $('#progress-text').textContent = (pct >= 10 || pct === 0 ? Math.round(pct) : pct) + '%';
  $('#btn-stats').title = `${fmt(done)} of ${fmt(coll.length)} collectibles found. Click for details`;
}
function refresh() {
  visibleList = M.filter(passes);
  layer.setData(visibleList);
  $('#vis-count').textContent = `· ${fmt(visibleList.length)} shown`;
  renderCategories(); renderResults(); renderProgress(); renderModes();
}

/* ---------- drawer ---------- */
function openMarker(key, fly = true) {
  const m = BYKEY.get(key); if (!m) return;
  const c = C[m.c], g = c.group;
  if (!S.cats[c.id]) { S.cats[c.id] = true; save(); refresh(); }
  openKey = key;
  const w = { X: null };
  const setDone = c.markers.filter(isDone).length;
  const body = $('#drawer-body'); body.className = 'drawer-body-anim';
  body.innerHTML = `
    <div class="hero" style="--hero:${g.color}">
      <span class="chip" style="background:${g.color}">${svg(g.icon)}${esc(g.name)}</span>
      <h3>${esc(m.name)}</h3>
      <div class="badges">
        <span class="badge">${esc(c.name)}</span>
        <span class="badge exact">📍 exact game position</span>
        ${c.collectible ? `<span class="badge">${setDone}/${c.size || c.n} in set</span>` : ''}
        ${(m.status || []).map(t => `<span class="badge">${esc(t)}</span>`).join('')}
      </div>
    </div>
    ${m.desc && m.desc !== c.note ? `<div class="hint">${esc(m.desc)}</div>` : ''}
    ${guideBlock(m) || (m.desc ? `<div class="hint">${esc(m.desc)}</div>` : '')}
    <dl class="kv">
      <dt>Category</dt><dd><button class="link" id="d-cat">${esc(c.name)} (${c.n})</button></dd>
      <dt>Coordinates</dt><dd class="mono">X ${Math.round(m.x)} · Y ${Math.round(m.y)} · Z ${m.z}</dd>
      ${c.guide ? `<dt>Guide</dt><dd><a href="${esc(c.guide.url)}" target="_blank" rel="noopener nofollow">${esc(c.guide.author || 'source')}</a></dd>` : ''}
    </dl>
    ${detailsBlock(m)}
    ${c.collectible ? `<div class="setbar"><span>Set progress</span><div class="bar"><i style="width:${setDone / (c.size || c.n) * 100}%;background:${g.color}"></i></div></div>` : ''}
    <div class="actions">
      <button class="btn wide ${isDone(m) ? 'ok' : 'primary'}" id="d-col">${isDone(m) ? '✔ Collected' : 'Mark as collected'}</button>
      <button class="btn" id="d-zoom">🔍 Zoom here</button>
      <button class="btn" id="d-link">🔗 Copy link</button>
      <button class="btn" id="d-prev">‹ Previous</button>
      <button class="btn" id="d-next">Next in set ›</button>
      <a class="btn wide" target="_blank" rel="noopener" href="${issueURL('Correction: ' + m.name, `Marker key: ${m.key}\nCategory: ${c.name}\n\nWhat is wrong / what you saw in-game:\n`)}">⚑ Report a problem</a>
    </div>
    <div class="src">${m.lid ? `Landmark from <a href="https://map.gtadb.org" target="_blank" rel="noopener">GTA VI Landmarks Data</a> (CC BY 4.0), gtadb.org and contributors.` : `Exact in-game position from <a href="https://jeanropke.github.io/GTAVIMap/" target="_blank" rel="noopener">GTAVIMap</a> data on the <a href="https://map.gtadb.org" target="_blank" rel="noopener">gtadb.org</a> map (CC BY 4.0).`}</div>`;
  body.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => openMarker(b.dataset.jump));
  $('#d-col').onclick = e => { toggleCollected(key, e); openMarker(key, false); };
  $('#d-zoom').onclick = () => map.flyTo(toLL(m.x, m.y), 6.5, { duration: REDUCED ? 0 : 1 });
  $('#d-link').onclick = () => { navigator.clipboard?.writeText(location.href.split('#')[0] + '#m=' + key); toast('Link copied'); };
  $('#d-cat').onclick = () => { for (const k in S.cats) S.cats[k] = k === c.id; save(); refresh(); fitCats([c]); };
  const sib = c.markers, idx = sib.indexOf(m);
  $('#d-prev').onclick = () => openMarker(sib[(idx - 1 + sib.length) % sib.length].key);
  $('#d-next').onclick = () => openMarker(sib[(idx + 1) % sib.length].key);
  showDrawer(true);
  history.replaceState(null, '', '#m=' + key);
  placeSel(m);
  renderResults();
  if (fly) {
    const z = Math.max(map.getZoom(), 5), pad = MOBILE() ? [0, 140] : [-200, 0];
    const target = map.unproject(map.project(toLL(m.x, m.y), z).subtract(pad), z);
    map.flyTo(target, z, { duration: REDUCED ? 0 : 1.1 });
  }
}
function placeSel(m) {
  if (selMarker) map.removeLayer(selMarker);
  if (!m) return;
  selMarker = L.marker(toLL(m.x, m.y), { interactive: false, keyboard: false, zIndexOffset: 1000,
    icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="sel-ring" style="--c:${C[m.c].group.color}"><i></i><i></i></div>` }) }).addTo(map);
}
function showDrawer(on) {
  $('#drawer').classList.toggle('open', on);
  document.body.classList.toggle('drawer-open', on);
  document.documentElement.style.setProperty('--drawer-w', on && !MOBILE() ? '402px' : '0px');
  if (!on) { openKey = null; placeSel(null); history.replaceState(null, '', location.pathname + location.search); renderResults(); }
}
function toggleCollected(key, ev) {
  const was = !!S.collected[key];
  if (was) delete S.collected[key]; else S.collected[key] = 1;
  save(); layer._draw(); renderCategories(); renderResults(); renderProgress();
  if (!was) {
    const m = BYKEY.get(key), c = C[m.c];
    const x = ev?.clientX ?? ev?.target?.getBoundingClientRect?.().left ?? innerWidth / 2, y = ev?.clientY ?? ev?.target?.getBoundingClientRect?.().top ?? innerHeight / 2;
    burst(x, y, c.group.color);
    if (c.collectible && c.markers.every(isDone)) setTimeout(() => { toast(`🏆 ${c.name}: set complete!`); burst(innerWidth / 2, innerHeight / 3, '#ffc04a', 80); }, 250);
  }
}

/* ---------- fx ---------- */
function burst(x, y, color, n = 28) {
  if (REDUCED) return;
  const fx = $('#fx'), cols = [color, '#ffffff', '#ffc04a', '#ff4f86', '#3fd0e0'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = cols[i % cols.length]; fx.append(p);
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120, rot = Math.random() * 720 - 360;
    p.animate([{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * v}px), calc(-50% + ${Math.sin(a) * v - 40}px)) rotate(${rot / 2}deg)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * v * 1.3}px), calc(-50% + ${Math.sin(a) * v + 90}px)) rotate(${rot}deg)`, opacity: 0 }],
      { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
  }
}
function toast(msg) { $$('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2400); }

/* ---------- custom markers ---------- */
function drawCustom() {
  customLayer.clearLayers();
  for (const m of S.custom) {
    L.marker(toLL(m.x, m.y), { draggable: true, title: m.title, icon: L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: `<div class="cpin" style="background:${esc(m.color)}">${svg('pin')}</div>` }) })
      .on('click', () => openCustom(m.id))
      .on('dragend', e => { Object.assign(m, fromLL(e.target.getLatLng())); save(); toast('Marker moved'); })
      .addTo(customLayer);
  }
}
function addCustomDialog(p, existing) {
  const m = existing || { id: 'c' + Date.now().toString(36), x: p.x, y: p.y, title: '', note: '', color: '#ffffff' };
  dialog(`<h2>${existing ? 'Edit' : 'Add'} my marker</h2>
    <label>Title</label><input type="text" id="cm-t" maxlength="80" value="${esc(m.title)}" placeholder="e.g. Good parking spot">
    <label>Note</label><input type="text" id="cm-n" maxlength="300" value="${esc(m.note)}">
    <label>Color</label><input type="color" id="cm-c" value="${esc(m.color)}">
    <p class="muted">Personal markers are stored only in this browser (included in Settings → Export). Drag to move.</p>
    <p style="display:flex;gap:8px"><button type="button" class="btn primary" id="cm-save">Save</button> ${existing ? '<button type="button" class="btn" id="cm-del">Delete</button>' : ''}</p>`);
  $('#cm-t').focus();
  $('#cm-save').onclick = () => {
    m.title = $('#cm-t').value.trim() || 'My marker'; m.note = $('#cm-n').value.trim(); m.color = /^#[0-9a-f]{6}$/i.test($('#cm-c').value) ? $('#cm-c').value : '#ffffff';
    if (!existing) S.custom.push(m); save(); drawCustom(); $('#dlg').close(); toast('Marker saved');
  };
  existing && ($('#cm-del').onclick = () => { S.custom = S.custom.filter(x => x.id !== m.id); save(); drawCustom(); $('#dlg').close(); showDrawer(false); });
}
function openCustom(id) {
  const m = S.custom.find(x => x.id === id); if (!m) return;
  openKey = null; placeSel(null);
  const body = $('#drawer-body'); body.className = 'drawer-body-anim';
  body.innerHTML = `<div class="hero" style="--hero:${esc(m.color)}"><span class="chip" style="background:${esc(m.color)}">${svg('pin')}My marker</span><h3>${esc(m.title)}</h3></div>
    <div class="hint">${esc(m.note || 'No note.')}</div><p class="muted">Drag the pin on the map to move it.</p>
    <div class="actions"><button class="btn wide" id="cm-edit">Edit</button></div>`;
  $('#cm-edit').onclick = () => addCustomDialog(null, m);
  showDrawer(true);
}

/* ---------- search ---------- */
let INDEX;
function buildIndex() { INDEX = M.map(m => norm(m.name + ' ' + C[m.c].name + ' ' + C[m.c].group.name + ' ' + (m.named ? m.desc : '') + ' ' + (m.area || ''))); }
function search(q) {
  const terms = norm(q).split(/\s+/).filter(Boolean); if (!terms.length) return { cats: [], marks: [] };
  const cats = C.filter(c => terms.every(t => norm(c.name + ' ' + c.group.name).includes(t))).sort((a, b) => b.n - a.n).slice(0, 5);
  const res = [];
  for (let i = 0; i < M.length; i++) {
    const h = INDEX[i]; if (!terms.every(t => h.includes(t))) continue;
    const m = M[i], nn = norm(m.name);
    let s = terms.reduce((a, t) => a + (nn.startsWith(t) ? 6 : nn.includes(t) ? 3 : 0), 0) + (m.named ? 2 : 0) + (C[m.c].group.veh ? -2 : 0);
    res.push([s, m]);
  }
  res.sort((a, b) => b[0] - a[0]);
  return { cats, marks: res.slice(0, 30).map(r => r[1]), total: res.length };
}
function hl(text, q) {
  const n = norm(text), marks = new Array(text.length).fill(false);
  for (const t of norm(q).split(/\s+/).filter(x => x.length > 1)) { let i = n.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) marks[k] = true; i = n.indexOf(t, i + t.length); } }
  let out = '', open = false;
  for (let i = 0; i < text.length; i++) { if (marks[i] && !open) { out += '<mark>'; open = true; } else if (!marks[i] && open) { out += '</mark>'; open = false; } out += esc(text[i]); }
  return out + (open ? '</mark>' : '');
}
function initSearch() {
  const input = $('#search'), box = $('#search-results'); let act = 0, items = [], q = '', timer;
  const draw = () => {
    if (!q) { box.hidden = true; return; }
    const r = search(q); items = [...r.cats.map(c => ({ t: 'c', c })), ...r.marks.map(m => ({ t: 'm', m }))];
    box.hidden = false;
    if (!items.length) { box.innerHTML = '<button disabled>No matches</button>'; return; }
    act = Math.min(act, items.length - 1);
    box.innerHTML = items.map((it, i) => it.t === 'c'
      ? `<button class="${i === act ? 'active' : ''}" data-i="${i}"><span class="ico" style="background:${it.c.group.color}">${svg(it.c.group.icon)}</span><span>Show all <b>${hl(it.c.name, q)}</b></span><small>${it.c.n} on map</small></button>`
      : `<button class="${i === act ? 'active' : ''}" data-i="${i}"><span class="ico" style="background:${C[it.m.c].group.color}">${svg(C[it.m.c].group.icon)}</span><span>${hl(it.m.name, q)}</span><small>${esc(C[it.m.c].name)}</small></button>`).join('')
      + (r.total > 30 ? `<div class="more">${fmt(r.total)} matches · showing best 30</div>` : '');
    box.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', () => { q = input.value.trim(); act = 0; clearTimeout(timer); timer = setTimeout(draw, 90); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, items.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && items[act]) pick(items[act]);
    else if (e.key === 'Escape') { input.value = ''; q = ''; draw(); input.blur(); }
  });
  box.addEventListener('mousedown', e => { const b = e.target.closest('button[data-i]'); if (b) { e.preventDefault(); pick(items[+b.dataset.i]); } });
  input.addEventListener('blur', () => setTimeout(() => box.hidden = true, 150));
  input.addEventListener('focus', () => { if (q) draw(); });
  const pick = it => {
    box.hidden = true; input.blur();
    if (it.t === 'c') { for (const k in S.cats) S.cats[k] = k === it.c.id; S.status = 'all'; save(); syncControls(); refresh(); fitCats([it.c]); toast(`Showing ${it.c.name} (${it.c.n})`); }
    else { if (S.status !== 'all') { S.status = 'all'; syncControls(); } openMarker(it.m.key); }
  };
}

/* ---------- the two main views: Money makers + Easter eggs ---------- */
function modeEntries(mode) {
  if (mode === 'money') return MONEY.map(e => ({ id: e.id, label: e.title, emoji: e.emoji, cats: moneyCats(e) })).filter(e => e.cats.length);
  const gi = G.findIndex(g => g.id === 'easter_eggs');
  return C.filter(c => c.g === gi).sort((a, b) => b.n - a.n).map(c => ({ id: c.id, label: c.name, cats: [c] }));
}
const modeCats = mode => modeEntries(mode).flatMap(e => e.cats);
function activeMode() {
  const on = C.filter(c => S.cats[c.id]); if (!on.length) return null;
  for (const mode of ['money', 'eggs']) { const ids = new Set(modeCats(mode).map(c => c.id)); if (on.every(c => ids.has(c.id))) return mode; }
  return null;
}
function setMode(mode) {
  if (activeMode() === mode) { S.cats = defaultCats(); save(); refresh(); map.flyToBounds(LAND, { duration: REDUCED ? 0 : .9 }); return; }
  const cats = modeCats(mode);
  for (const k in S.cats) S.cats[k] = false;
  cats.forEach(c => S.cats[c.id] = true);
  S.status = 'all'; save(); syncControls(); refresh(); fitCats(cats);
  if (MOBILE()) closeSidebar();
}
function renderModes() {
  if (!$('#mode-chips')) return;
  const mode = activeMode(), sum = m => fmt(modeCats(m).reduce((a, c) => a + c.n, 0));
  $('#mode-money-sub').textContent = `${sum('money')} spots · vaults, safes, jewelry, ATMs`;
  $('#mode-eggs-sub').textContent = `${sum('eggs')} spots · UFOs, Skunk Ape, portals, bunkers`;
  for (const m of ['money', 'eggs']) { const b = $('#mode-' + m); b.classList.toggle('on', mode === m); b.setAttribute('aria-pressed', mode === m); }
  const box = $('#mode-chips'); box.hidden = !mode; if (!mode) return;
  const ents = modeEntries(mode), allOn = ents.every(e => e.cats.every(c => S.cats[c.id]));
  box.innerHTML = `<button type="button" class="mchip ${allOn ? 'on' : ''}" data-i="all">All</button>` +
    ents.map((e, i) => { const on = !allOn && e.cats.every(c => S.cats[c.id]); return `<button type="button" class="mchip ${on ? 'on' : ''}" data-i="${i}">${e.emoji ? e.emoji + ' ' : ''}${esc(e.label)}</button>`; }).join('') +
    (mode === 'money' ? `<button type="button" class="mchip guide" data-i="guide">ⓘ Guide</button>` : '');
  box.querySelectorAll('.mchip').forEach(b => b.onclick = () => {
    if (b.dataset.i === 'guide') return moneyDialog();
    const pick = b.dataset.i === 'all' ? ents : [ents[+b.dataset.i]], cats = pick.flatMap(e => e.cats);
    for (const k in S.cats) S.cats[k] = false; cats.forEach(c => S.cats[c.id] = true);
    save(); refresh(); fitCats(cats);
  });
}
function showAdvanced(on) {
  $('#advanced').hidden = !on; $('#btn-more').setAttribute('aria-expanded', on);
  $('#sidebar').classList.toggle('adv-open', on);
}

/* ---------- money makers ---------- */
// Curated from the dataset's own categories and notes. No payout figures are invented: the data has none.
const MONEY = [
  { id: 'vaults', title: 'Bank vaults', emoji: '🏦', conf: 'Vault confirmed in game files', ok: true, cats: ['big_banks'],
    how: 'Big banks with a vault configured in the game files. Open one on the map to see its name and exact spot.' },
  { id: 'jewelry', title: 'Jewelry stores', emoji: '💎', conf: 'Locations from game files', ok: true, cats: ['native_high_end_jewelry_stores', 'native_low_end_jewelry_stores', 'native_jewelry_stores_unclassified'],
    how: 'High-end and low-end jewelry stores across Leonida. High-end stores are listed separately so you can go straight to them.' },
  { id: 'safes', title: 'Safes', emoji: '🔐', conf: 'Some need a code found in-game', ok: true, cats: ['native_keypad_safes'],
    how: 'Keypad safes hidden in buildings. Many have no fixed code in the game data; others use a code set by the game that you have to find in-game. Open a safe on the map to read its note.' },
  { id: 'atms', title: 'Towable ATMs', emoji: '🏧', conf: 'Configured as towable in game files', ok: true, cats: ['atm_towables'],
    how: 'ATMs the game files mark as towable in the story, so they can be towed away. Each pin is one ATM.' },
  { id: 'stores', title: 'Store robberies', emoji: '🏪', conf: 'Robbery availability not confirmed', ok: false, cats: ['native_region_convenience_stores', 'native_region_liquor_stores', 'native_region_fast_food', 'native_region_pawn_shops', 'native_region_payday_loans', 'native_region_banks'],
    how: 'Convenience and liquor stores, fast food, pawn shops, payday lenders and bank branches. The data notes that not every location is confirmed robbable.' },
  { id: 'treasure', title: 'Treasure & valuables', emoji: '🪙', conf: 'Collectibles: resale value not in data', ok: false, cats: ['native_kentons_treasures', 'native_luxury_watches'],
    how: "Kenton's sunken treasure sets (use the metal detector around each wreck) and luxury watches. The data doesn't say what they sell for." },
  { id: 'crime', title: 'Criminal work', emoji: '🕶️', conf: 'Access can depend on story progress', ok: false, cats: ['contacts', 'criminals', 'native_operation_the_guardia_brothers', 'native_operation_final_chapter', 'native_operation_kingfishers', 'native_operation_kolt_associates', 'native_operation_la_polilla_negra', 'native_operation_m7', 'native_operation_ptt_youngin', 'native_operation_san4san'],
    how: 'Contacts, criminals and illegal operations (Kolt & Associates, San4San, Kingfishers and more): the people who hand out jobs. Some only open up later in the story.' },
];
const catById = id => C.find(c => c.id === id);
function moneyCats(entry) { return entry.cats.map(catById).filter(Boolean); }
function showMoney(entries, label) {
  const cats = entries.flatMap(moneyCats); if (!cats.length) return;
  for (const k in S.cats) S.cats[k] = false;
  cats.forEach(c => S.cats[c.id] = true);
  S.status = 'all'; save(); syncControls(); refresh();
  fitCats(cats);
  document.body.classList.add('money-mode');
  toast(`💰 ${label}: ${fmt(cats.reduce((a, c) => a + c.n, 0))} spots on the map`);
}
function moneyDialog() {
  const rows = MONEY.map(e => ({ e, cats: moneyCats(e) })).filter(r => r.cats.length);
  const total = rows.reduce((a, r) => a + r.cats.reduce((b, c) => b + c.n, 0), 0);
  dialog(`<div class="mm-head"><div class="mm-coin">$</div><div><h2>Money makers</h2><p class="muted">Money-making spots found in the game data: ${fmt(total)} locations across ${rows.length} types. No payout figures are listed because the data doesn't include them.</p></div></div>
    <button type="button" class="btn primary wide-btn" id="mm-all">💰 Show all money makers on the map</button>
    <div class="mm-grid">${rows.map((r, i) => `
      <div class="mm-card" style="animation-delay:${i * 50}ms">
        <div class="mm-top"><span class="mm-emoji">${r.e.emoji}</span><div><b>${esc(r.e.title)}</b><span class="mm-count">${fmt(r.cats.reduce((a, c) => a + c.n, 0))} spots</span></div></div>
        <p>${esc(r.e.how)}</p>
        <span class="mm-conf ${r.e.ok ? 'ok' : ''}">${r.e.ok ? '✔' : '⚠'} ${esc(r.e.conf)}</span>
        <div class="mm-cats">${r.cats.map(c => `<button type="button" class="mm-cat" data-c="${c.i}" title="Show only ${esc(c.name)}">${esc(c.name)} <small>${c.n}</small></button>`).join('')}</div>
        <button type="button" class="btn mm-show" data-e="${r.e.id}">Show on map →</button>
      </div>`).join('')}</div>
    <p class="muted">Tip: right-click a spot once you've hit it to mark it done. Then use "To find" to see only the ones left.</p>`);
  $('#mm-all').onclick = () => { $('#dlg').close(); showMoney(MONEY, 'All money makers'); };
  $$('.mm-show').forEach(b => b.onclick = () => { const e = MONEY.find(x => x.id === b.dataset.e); $('#dlg').close(); showMoney([e], e.title); });
  $$('.mm-cat').forEach(b => b.onclick = () => { const c = C[+b.dataset.c]; $('#dlg').close(); showMoney([{ cats: [c.id] }], c.name); });
}

/* ---------- dialogs ---------- */
function dialog(html) { $('#dlg-body').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); }
function layersDialog() {
  const styles = [['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night'], ['vintage', 'Vintage'], ['mono', 'Mono']];
  const filt = { day: 'none', dusk: 'sepia(.3) saturate(1.2) brightness(.85)', night: 'brightness(.4) saturate(.7) hue-rotate(20deg) contrast(1.2)', vintage: 'sepia(.75) saturate(.75)', mono: 'grayscale(1) contrast(1.1)' };
  dialog(`<h2>Map style</h2>
    <div class="styles">${styles.map(([k, n]) => `<button type="button" class="style-card ${S.style === k ? 'on' : ''}" data-s="${k}"><div class="thumb" style="filter:${filt[k]}"></div><span>${n}</span></button>`).join('')}</div>
    <h3>Overlays</h3>
    <label class="switch" style="margin:8px 0"><input type="checkbox" id="ly-mini" ${S.minimap ? 'checked' : ''}><i></i> Minimap</label>
    <label>Marker size (<span id="mk-v">${Math.round(S.mk * 100)}</span>%)</label><input type="range" id="st-mk" min="0.6" max="1.8" step="0.1" value="${S.mk}">
    <p class="muted">Base map: GTA VI Map Tiles (CC BY 4.0), gtadb.org and contributors.</p>`);
  $$('.style-card').forEach(b => b.onclick = () => { S.style = b.dataset.s; save(); applyStyle(); $$('.style-card').forEach(x => x.classList.toggle('on', x === b)); });
  $('#ly-mini').onchange = e => { S.minimap = e.target.checked; save(); $('#minimap-wrap').hidden = !S.minimap; if (S.minimap && !mini) initMinimap(); };
  $('#st-mk').oninput = e => { S.mk = +e.target.value; save(); sprites.clear(); layer._draw(); $('#mk-v').textContent = Math.round(S.mk * 100); };
}
function statsDialog() {
  const rows = G.map((g, gi) => ({ g, cats: C.filter(c => c.g === gi && c.collectible) })).filter(r => r.cats.length);
  const all = rows.flatMap(r => r.cats.flatMap(c => c.markers)), done = all.filter(isDone).length;
  dialog(`<h2>Collectible progress</h2>
    <div class="stat-grid"><div class="stat"><b>${fmt(done)}</b><span>found</span></div><div class="stat"><b>${fmt(all.length - done)}</b><span>remaining</span></div><div class="stat"><b>${all.length ? Math.round(done / all.length * 100) : 0}%</b><span>complete</span></div></div>
    ${rows.map(r => `<h3>${esc(r.g.name)}</h3>` + r.cats.map(c => { const d = c.markers.filter(isDone).length; return `
      <button type="button" class="stat-row" data-c="${c.i}"><span class="dot" style="background:${r.g.color}">${svg(r.g.icon)}</span><div>${esc(c.name)}<div class="bar"><i data-w="${d / c.n * 100}" style="background:${r.g.color}"></i></div></div><small>${d}/${c.n}</small></button>`; }).join('')).join('')}`);
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.stat-row .bar i').forEach(i => i.style.width = i.dataset.w + '%')));
  $$('.stat-row').forEach(b => b.onclick = () => { const c = C[+b.dataset.c]; for (const k in S.cats) S.cats[k] = k === c.id; S.status = 'todo'; save(); syncControls(); refresh(); fitCats([c]); $('#dlg').close(); });
}
function settingsDialog() {
  dialog(`<h2>Settings</h2>
    <h3>Backup</h3>
    <p>Progress, filters and personal markers live in this browser. Export them to move to another device.</p>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="st-exp">⬇ Export</button> <label class="btn" style="margin:0">⬆ Import<input type="file" id="st-imp" accept="application/json" hidden></label></p>
    <h3>Reset</h3>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="st-reset">Reset collected progress</button> <button type="button" class="btn" id="st-rmc">Delete my markers</button></p>
    <h3>Shortcuts</h3>
    <p class="muted"><b>/</b> or <b>Ctrl K</b> search · <b>Esc</b> close · <b>C</b> collect the open marker · <b>←/→</b> previous/next in set · <b>F</b> fit map · <b>N</b> cycle style · <b>M</b> money makers · <b>right-click</b> a marker to toggle collected, or empty map to add your own marker.</p>`);
  $('#st-exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'isolative-map', v: 2, state: S }, null, 1)], { type: 'application/json' })); a.download = 'isolative-map-backup.json'; a.click(); };
  $('#st-imp').onchange = async e => {
    try {
      const j = JSON.parse(await e.target.files[0].text()); if (j.app !== 'isolative-map' || typeof j.state !== 'object') throw 0;
      const st = j.state;
      S.collected = Object.fromEntries(Object.entries(st.collected || {}).filter(([k]) => BYKEY.has(k)).map(([k]) => [k, 1]));
      if (st.cats && typeof st.cats === 'object') for (const c of C) if (c.id in st.cats) S.cats[c.id] = !!st.cats[c.id];
      S.custom = (Array.isArray(st.custom) ? st.custom : []).filter(m => m && typeof m.x === 'number' && typeof m.y === 'number')
        .map(m => ({ id: String(m.id).slice(0, 40), x: m.x, y: m.y, title: String(m.title || '').slice(0, 80), note: String(m.note || '').slice(0, 300), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#ffffff' }));
      save(); refresh(); drawCustom(); toast('Backup imported'); $('#dlg').close();
    } catch { toast('That file is not a valid backup'); }
  };
  $('#st-reset').onclick = () => { S.collected = {}; save(); refresh(); toast('Progress reset'); };
  $('#st-rmc').onclick = () => { S.custom = []; save(); drawCustom(); toast('Markers deleted'); };
}
function aboutDialog() {
  dialog(`<h2>About Isolative Map</h2>
    <p>A free, open-source, <b>unofficial</b> fan map for Grand Theft Auto VI. No ads, no tracking, no accounts.</p>
    <h3>Credits</h3>
    <ul><li><b>Map tiles:</b> "GTA VI Map Tiles (CC BY 4.0) — <a href="https://map.gtadb.org" target="_blank" rel="noopener">https://map.gtadb.org</a>", gtadb.org and all contributors. Licence: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Changes: re-hosted unmodified; markers drawn on top. The game world depicted is © Rockstar Games; this non-commercial fan use follows <a href="https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz" target="_blank" rel="noopener">Rockstar's policy on posting copyrighted material</a>.</li>
    <li><b>Landmarks:</b> "GTA VI Landmarks Data (CC BY 4.0) — <a href="https://map.gtadb.org" target="_blank" rel="noopener">https://map.gtadb.org</a>", gtadb.org and all contributors. Changes: converted to compact JSON.</li>
    <li><b>Location data:</b> <a href="https://jeanropke.github.io/GTAVIMap/" target="_blank" rel="noopener">GTAVIMap</a> by jeanropke. Its author permits reuse of the collected data, subject to the rights of the game's owners. Some categories credit community guides, shown on each marker.</li>
    <li><b>This site's code</b> is original (MIT). Markers use exact in-game world coordinates, the same system as the gtadb tiles.</li></ul>
    <h3>Not affiliated</h3>
    <p>Not made, endorsed or sponsored by Rockstar Games or Take-Two Interactive. "Grand Theft Auto", "GTA" and in-game names are trademarks or copyrighted material of their respective owners.</p>
    <h3>Corrections & removal</h3>
    <p>Wrong position, or you own something here and want it removed? <a href="https://github.com/${CONFIG.repo}/issues" target="_blank" rel="noopener">Open an issue on GitHub</a>. Removal requests are honoured promptly.</p>`);
}

/* ---------- mobile sidebar ---------- */
const openSidebar = () => { if (MOBILE()) $('#sidebar').classList.add('open'); };
const closeSidebar = () => $('#sidebar').classList.remove('open');

/* ---------- wire up ---------- */
function syncControls() {
  const idx = ['all', 'todo', 'done'].indexOf(S.status);
  $$('#seg-status button').forEach(b => b.classList.toggle('on', b.dataset.v === S.status));
  $('.seg-glider').style.transform = `translateX(${idx * 100}%)`;
  $('#sort').value = S.sort;
}
function bind() {
  $$('#seg-status button').forEach(b => b.onclick = () => { S.status = b.dataset.v; save(); syncControls(); refresh(); });
  $('#cat-filter').addEventListener('input', renderCategories);
  $('#cat-all').onclick = () => { for (const k in S.cats) S.cats[k] = true; save(); refresh(); };
  $('#cat-none').onclick = () => { for (const k in S.cats) S.cats[k] = false; save(); refresh(); };
  $('#cat-default').onclick = () => { document.body.classList.remove('money-mode'); S.cats = defaultCats(); S.status = 'all'; save(); syncControls(); refresh(); map.flyToBounds(LAND, { duration: REDUCED ? 0 : .9 }); };
  $('#sort').onchange = e => { S.sort = e.target.value; save(); renderResults(); };
  $('#drawer-close').onclick = () => showDrawer(false);
  $('#btn-layers').onclick = layersDialog;
  $('#btn-settings').onclick = settingsDialog;
  $('#btn-about').onclick = aboutDialog;
  $('#btn-stats').onclick = statsDialog;
  const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
  on('#mode-money', () => setMode('money'));
  on('#mode-eggs', () => setMode('eggs'));
  on('#btn-more', () => showAdvanced(true));
  on('#adv-back', () => showAdvanced(false));
  $('#btn-sidebar').onclick = () => MOBILE() ? $('#sidebar').classList.toggle('open') : document.body.classList.toggle('panel-hidden');
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); $('#search').focus(); $('#search').select(); return; }
    if (typing || $('#dlg').open) return;
    if (e.key === 'Escape') { showDrawer(false); closeSidebar(); }
    else if (e.key === 'c' && openKey) { toggleCollected(openKey, { clientX: innerWidth - 200, clientY: innerHeight / 2 }); openMarker(openKey, false); }
    else if (e.key === 'ArrowRight' && openKey) $('#d-next')?.click();
    else if (e.key === 'ArrowLeft' && openKey) $('#d-prev')?.click();
    else if (e.key === 'm') moneyDialog();
    else if (e.key === 'f') map.flyToBounds(LAND, { duration: REDUCED ? 0 : .9 });
    else if (e.key === 'n') { const st = ['day', 'dusk', 'night', 'vintage', 'mono']; S.style = st[(st.indexOf(S.style) + 1) % st.length]; save(); applyStyle(); toast('Style: ' + S.style); }
  });
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('resize', () => { if ($('#drawer').classList.contains('open')) showDrawer(true); });
}
function fromHash() { const k = location.hash.match(/m=([\w-]+)/); if (k && BYKEY.has(k[1])) { openMarker(k[1]); return true; } return false; }

(async () => {
  // A browser can keep an older cached index.html next to this newer script. Fetch a fresh page once instead of failing.
  if (!document.getElementById('mode-money')) {
    if (!sessionStorage.getItem('imap.reloaded')) { sessionStorage.setItem('imap.reloaded', '1'); location.replace(location.pathname + '?fresh=' + Date.now() + location.hash); return; }
  } else sessionStorage.removeItem('imap.reloaded');
  try { await load(); }
  catch (e) { $('.splash-sub').textContent = 'Could not load map data: ' + e.message; return; }
  try {
    initMap(); bind(); syncControls(); initSearch();
    splash(80);
    buildIndex();
    refresh(); drawCustom();
  } catch (e) { console.error(e); document.body.classList.remove('booting'); if (!map) return; }
  await new Promise(r => { map.eachLayer(l => l instanceof L.TileLayer && l.once('load', r)); setTimeout(r, 2500); });
  splash(100);
  await sleep(REDUCED ? 0 : 200);
  document.body.classList.remove('booting');
  initMinimap();
  if (!fromHash()) { map.setZoom(map.getZoom() - 0.5, { animate: false }); map.flyToBounds(LAND, { duration: REDUCED ? 0 : 1.2, paddingTopLeft: MOBILE() ? [0, 0] : [350, 0] }); }
})();
})();
