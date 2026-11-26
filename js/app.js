/* Isolative Map — unofficial GTA VI companion map. Original code, MIT licensed. */
(() => {
'use strict';

const CONFIG = { repo: 'BOUADEIKHEIREDDINE/isolative-map', storeKey: 'imap.v1', units: 1000, world: 256, nativeZoom: 5 };
const SCALE = CONFIG.world / CONFIG.units;
const BOUNDS = [[-CONFIG.world, 0], [0, CONFIG.world]];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const toLL = p => Array.isArray(p) ? [-p[1] * SCALE, p[0] * SCALE] : [-p.y * SCALE, p.x * SCALE];
const fromLL = ll => ({ x: Math.round(ll.lng / SCALE * 10) / 10, y: Math.round(-ll.lat / SCALE * 10) / 10 });
const issueURL = (title, body, labels = 'location') =>
  `https://github.com/${CONFIG.repo}/issues/new?labels=${encodeURIComponent(labels)}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const ICONS = {
  card: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm6 4l-3 5h6zm-4 9h8v2H8z',
  flamingo: 'M14 3a3 3 0 0 1 3 3h-2a1 1 0 1 0-1 1c3 0 5 3 4 6-1 2-3 3-5 3v5h-2v-5c-3 0-5-2-5-4 2 1 4 1 6 0 2-1 1-3-1-3a3 3 0 0 1 0-6h3z',
  meteor: 'M3 3l9 6-1 1zm4 0l8 7-1 1zm-4 4l7 5-1 1zM15 10a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
  scan: 'M3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  style: 'M12 2c4 0 7 3 7 7 0 3-2 5-3 6v6H8v-6c-1-1-3-3-3-6 0-4 3-7 7-7zm-2 15v2h4v-2z',
  book: 'M4 4c3 0 6 0 8 2 2-2 5-2 8-2v15c-3 0-6 0-8 2-2-2-5-2-8-2zm2 2v11c2 0 4 0 5 1V7C10 6 8 6 6 6z',
  dog: 'M5 4l3 3h6l3-3 2 6c0 5-3 9-7 9s-7-4-7-9zm4 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  eye: 'M12 5c5 0 9 4 10 7-1 3-5 7-10 7S3 15 2 12c1-3 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  egg: 'M12 2c4 0 7 7 7 12a7 7 0 0 1-14 0C5 9 8 2 12 2z',
  wave: 'M2 15c3-3 5-3 7 0s4 3 7 0 4-3 6 0v4c-2-3-4-3-6 0s-5 3-7 0-4-3-7 0zM12 3l4 7H8z',
  car: 'M5 11l2-5h10l2 5h1a1 1 0 0 1 1 1v5h-2v2h-3v-2H8v2H5v-2H3v-5a1 1 0 0 1 1-1zm3-3l-1 3h10l-1-3zM6 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm12 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  wrench: 'M21 6l-4 4-3-3 4-4a6 6 0 0 0-8 8L3 18l3 3 7-7a6 6 0 0 0 8-8z',
  gun: 'M3 7h17v4h-6l-1 2h-3l-1 6H5l1-6H3z',
  ramp: 'M2 20L20 8v12zM16 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  lotus: 'M12 4c2 3 2 6 0 10-2-4-2-7 0-10zm-7 5c3 0 5 2 6 6-3 0-5-2-6-6zm14 0c-1 4-3 6-6 6 1-4 3-6 6-6zM3 17h18v2H3z',
  pin: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k] || ICONS.pin}"/></svg>`;

/* ---------- state ---------- */
const defaults = { collected: {}, cats: {}, status: 'all', region: '', precision: '', verified: false, sort: 'cat', mk: 1, custom: [], placed: {}, baseOpacity: 1, base: 'atlas', style: 'day', minimap: true, labels: true };
let S;
try { S = Object.assign({}, defaults, JSON.parse(localStorage.getItem(CONFIG.storeKey) || '{}')); } catch { S = { ...defaults }; }
if (!['atlas', 'game', 'user'].includes(S.base)) S.base = 'atlas';
const save = () => { try { localStorage.setItem(CONFIG.storeKey, JSON.stringify(S)); } catch {} };

let META, GEO = {}, ITEMS = [], CAT = {}, REGION = {};
let map, mini, miniRect, atlasLayer, gameLayer, userImage, pinLayer, regionLayer, customLayer, shapeLayer, labelLayer, spotlight;
let placing = null, openId = null, query = '', hasGameTiles = false;

const splash = pct => { const b = $('#splash-bar'); if (b) b.style.width = pct + '%'; };

/* ---------- IndexedDB (local-only user map image) ---------- */
const idb = (() => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('imap', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('blobs', mode); const q = fn(t.objectStore('blobs')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)) };
})();

/* ---------- data ---------- */
async function load() {
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error('Failed to load ' + u); return r.json(); });
  splash(20);
  const [meta, items, geo] = await Promise.all([get('data/meta.json'), get('data/items.json'), get('data/geo.json')]);
  splash(55);
  META = meta; ITEMS = items.items; GEO = geo;
  meta.categories.forEach(c => { CAT[c.id] = c; if (!(c.id in S.cats)) S.cats[c.id] = true; });
  meta.regions.forEach(r => REGION[r.id] = r);
  hasGameTiles = meta.gameTiles === true; // set to true only after running tools/art/tile.py image <map> tiles-game
  if (S.base === 'game' && !hasGameTiles) S.base = 'atlas';
}
const posOf = it => it.pos || S.placed[it.id] || null;
const precisionOf = it => posOf(it) ? 'exact' : it.region ? 'region' : 'unplaced';
function passes(it, ignoreCats = false) {
  if (!ignoreCats && !S.cats[it.cat]) return false;
  if (S.status === 'todo' && S.collected[it.id]) return false;
  if (S.status === 'done' && !S.collected[it.id]) return false;
  if (S.region && it.region !== S.region) return false;
  if (S.precision && precisionOf(it) !== S.precision) return false;
  if (S.verified && it.status !== 'verified') return false;
  return true;
}
const visible = () => ITEMS.filter(i => passes(i));

/* ---------- map ---------- */
function tileLayer(path) {
  return L.tileLayer(path + '/{z}/{x}/{y}.webp', { minZoom: -2, maxZoom: 8, minNativeZoom: 0, maxNativeZoom: CONFIG.nativeZoom, noWrap: true, bounds: BOUNDS, tileSize: 256, keepBuffer: 4, updateWhenZooming: false });
}
function initMap() {
  map = L.map('map', { crs: L.CRS.Simple, minZoom: -1, maxZoom: 6.25, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 90, maxBounds: [[-CONFIG.world * 1.25, -CONFIG.world * 0.25], [CONFIG.world * 0.25, CONFIG.world * 1.25]], maxBoundsViscosity: 0.8, zoomControl: false, attributionControl: true, fadeAnimation: true, zoomAnimation: true });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('').addAttribution('Original illustrated map · <a href="#" data-about>fan-made, not affiliated with Rockstar Games</a>');
  atlasLayer = tileLayer('tiles');
  if (hasGameTiles) gameLayer = tileLayer('tiles-game');
  (S.base === 'game' && gameLayer ? gameLayer : atlasLayer).addTo(map);
  map.createPane('shapes').style.zIndex = 390;
  map.createPane('labels').style.zIndex = 420;
  map.getPane('labels').style.pointerEvents = 'none';
  shapeLayer = L.layerGroup().addTo(map);
  labelLayer = L.layerGroup().addTo(map);
  regionLayer = L.layerGroup().addTo(map);
  pinLayer = L.layerGroup().addTo(map);
  customLayer = L.layerGroup().addTo(map);
  map.setView([-CONFIG.world / 2, CONFIG.world / 2], 1, { animate: false });
  applyStyle();
  buildRegions();

  map.on('click', e => {
    if (!placing) return;
    const p = fromLL(e.latlng);
    if (p.x < 0 || p.y < 0 || p.x > CONFIG.units || p.y > CONFIG.units) return;
    const it = ITEMS.find(i => i.id === placing);
    S.placed[it.id] = p; S.cats[it.cat] = true; S.precision = ''; save(); syncControls(); stopPlacing(); render(); openItem(it.id, false);
    const r = $('#map').getBoundingClientRect();
    burst(e.containerPoint.x + r.left, e.containerPoint.y + r.top, CAT[it.cat].color);
    contributeDialog(it, p);
  });
  map.on('contextmenu', e => addCustomDialog(fromLL(e.latlng)));
  map.on('mousemove', e => { const p = fromLL(e.latlng); $('#hud-coords').textContent = `x ${p.x.toFixed(0)} · y ${p.y.toFixed(0)}`; });
  map.on('zoomend', onZoom);
  map.on('move zoom', syncMini);
  document.addEventListener('click', e => { if (e.target.matches('[data-about]')) { e.preventDefault(); aboutDialog(); } });
  restoreUserImage();
  onZoom();
}
function onZoom() {
  const z = map.getZoom();
  $('#hud-zoom').textContent = 'zoom ' + (Math.round(z * 100) / 100);
  document.documentElement.style.setProperty('--lz', Math.max(0, Math.min(3, z - 1)).toFixed(2));
  $$('.map-label').forEach(l => l.classList.toggle('hidden', !S.labels || z > 5.2));
}
function applyStyle() {
  const c = $('#map').classList; ['day', 'dusk', 'night', 'vintage', 'mono'].forEach(s => c.toggle('style-' + s, S.style === s));
}

function buildRegions() {
  shapeLayer.clearLayers(); labelLayer.clearLayers();
  for (const r of META.regions) {
    const polys = (GEO[r.id] || []).map(p => p.map(toLL));
    if (!polys.length) continue;
    const shape = L.polygon(polys, { pane: 'shapes', color: '#3fd0e0', weight: 2, opacity: 0, fillColor: '#3fd0e0', fillOpacity: 0, className: 'region-shape', smoothFactor: 1.5 });
    shape.on('mouseover', () => { if (S.region !== r.id) shape.setStyle({ opacity: .9, fillOpacity: .08 }); shape.getElement()?.classList.add('hot'); highlightBubble(r.id, true); });
    shape.on('mouseout', () => { if (S.region !== r.id) shape.setStyle({ opacity: 0, fillOpacity: 0 }); shape.getElement()?.classList.remove('hot'); highlightBubble(r.id, false); });
    shape.on('click', e => { if (placing) return; L.DomEvent.stopPropagation(e); focusRegion(r.id); });
    shape.regionId = r.id;
    shape.addTo(shapeLayer);
    const lab = r.label || { x: r.anchor.x, y: r.anchor.y - 34 };
    L.marker(toLL(lab), { pane: 'labels', interactive: false, keyboard: false,
      icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="map-label">${esc(r.name)}</div>` }) }).addTo(labelLayer);
  }
  updateSpotlight();
}
function focusRegion(id, fly = true) {
  S.region = S.region === id ? '' : id; save(); syncControls(); render();
  if (fly) {
    if (S.region) { const b = L.latLngBounds((GEO[id] || []).flat().map(toLL)); map.flyToBounds(b, { padding: [80, 80], duration: REDUCED ? 0 : 1.1, maxZoom: 4 }); }
    else map.flyToBounds(BOUNDS, { duration: REDUCED ? 0 : 1, padding: [20, 20] });
  }
}
function updateSpotlight() {
  if (!map) return;
  if (spotlight) { map.removeLayer(spotlight); spotlight = null; }
  shapeLayer.eachLayer(l => l.setStyle(l.regionId === S.region ? { opacity: 1, fillOpacity: 0, weight: 2.5 } : { opacity: 0, fillOpacity: 0, weight: 2 }));
  if (!S.region || !GEO[S.region]) return;
  const W = CONFIG.world, outer = [[-W * 3, -W * 2], [-W * 3, W * 3], [W * 2, W * 3], [W * 2, -W * 2]];
  spotlight = L.polygon([outer, ...GEO[S.region].map(p => p.map(toLL))], { pane: 'shapes', stroke: false, fillColor: '#02080d', fillOpacity: 0, className: 'spotlight', interactive: false }).addTo(map);
  requestAnimationFrame(() => spotlight && spotlight.setStyle({ fillOpacity: .55 }));
}
function highlightBubble(rid, on) { $$(`.bubble[data-r="${rid}"]`).forEach(b => b.classList.toggle('pulse', on)); }

async function restoreUserImage() { try { const blob = await idb.get('mapImage'); if (blob) setUserImage(blob, false); } catch {} }
function setUserImage(blob, persist = true) {
  if (userImage) { map.removeLayer(userImage); URL.revokeObjectURL(userImage._url); }
  userImage = L.imageOverlay(URL.createObjectURL(blob), BOUNDS, { opacity: S.baseOpacity, zIndex: 50 });
  applyBase();
  if (persist) idb.set('mapImage', blob).catch(() => toast('Could not save image locally'));
}
function applyBase() {
  [atlasLayer, gameLayer].forEach(l => l && map.hasLayer(l) && map.removeLayer(l));
  if (userImage && map.hasLayer(userImage)) map.removeLayer(userImage);
  if (S.base === 'user' && userImage) { atlasLayer.addTo(map); userImage.addTo(map); userImage.setOpacity(S.baseOpacity); }
  else if (S.base === 'game' && gameLayer) gameLayer.addTo(map);
  else { if (S.base !== 'user') S.base = 'atlas'; atlasLayer.addTo(map); }
}

/* ---------- minimap ---------- */
function initMinimap() {
  if (!S.minimap) { $('#minimap-wrap').hidden = true; return; }
  if (innerWidth <= 900) return;
  mini = L.map('minimap', { crs: L.CRS.Simple, zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, zoomSnap: 0, minZoom: -4 });
  L.imageOverlay('tiles/overview.webp', BOUNDS).addTo(mini);
  mini.fitBounds(BOUNDS, { animate: false });
  miniRect = L.rectangle(map.getBounds(), { className: 'mini-view', interactive: false }).addTo(mini);
  mini.on('click', e => map.flyTo(e.latlng, Math.max(map.getZoom(), 2.5), { duration: REDUCED ? 0 : .8 }));
  syncMini();
}
function syncMini() { if (miniRect) miniRect.setBounds(map.getBounds()); }

/* ---------- markers ---------- */
function pinIcon(color, icon, done, cls = '', selected = false) {
  const w = 30 * S.mk;
  return L.divIcon({ className: '', iconSize: [w, w], iconAnchor: [w / 2, w / 2 + w * 0.72],
    html: `<div class="pin-wrap ${selected ? 'selected' : ''}"><div class="pin ${done ? 'done' : ''} ${cls}" style="background:${color}">${svg(icon)}</div></div>` });
}
function drawMap(list) {
  pinLayer.clearLayers(); regionLayer.clearLayers(); customLayer.clearLayers();
  const byRegion = {};
  for (const it of list) {
    const p = posOf(it), c = CAT[it.cat];
    if (p) L.marker(toLL(p), { icon: pinIcon(c.color, c.icon, S.collected[it.id], '', openId === it.id), title: it.title, riseOnHover: true }).on('click', () => openItem(it.id)).addTo(pinLayer);
    else if (it.region) (byRegion[it.region] ||= []).push(it);
  }
  let k = 0;
  for (const [rid, arr] of Object.entries(byRegion)) {
    const r = REGION[rid]; if (!r) continue;
    const cats = [...new Set(arr.map(i => i.cat))].slice(0, 6);
    const done = arr.filter(i => S.collected[i.id]).length;
    const html = `<div class="bubble" data-r="${rid}" style="animation-delay:${(k++) * 70}ms" title="${esc(r.name)}: ${arr.length} items, approximate area">
      <span class="n">${arr.length}</span><span class="meta">${esc(r.name)}<small>${done}/${arr.length} found · approx. area</small></span>
      <span class="dots">${cats.map(c => `<i style="background:${CAT[c].color}"></i>`).join('')}</span></div>`;
    L.marker(toLL(r.anchor), { icon: L.divIcon({ className: 'region-icon', html, iconSize: [0, 0] }), title: r.name, riseOnHover: true })
      .on('click', () => { focusRegion(rid); openSidebar(); })
      .addTo(regionLayer);
  }
  for (const m of S.custom) {
    L.marker(toLL(m), { icon: pinIcon(m.color || '#ffffff', 'pin', false, 'custom'), draggable: true, title: m.title })
      .on('click', () => openCustom(m.id))
      .on('dragend', e => { Object.assign(m, fromLL(e.target.getLatLng())); save(); toast('Marker moved'); })
      .addTo(customLayer);
  }
}

/* ---------- sidebar ---------- */
function syncControls() {
  const idx = ['all', 'todo', 'done'].indexOf(S.status);
  $$('#seg-status button').forEach(b => b.classList.toggle('on', b.dataset.v === S.status));
  $('.seg-glider').style.transform = `translateX(${idx * 100}%)`;
  $('#f-region').value = S.region; $('#f-precision').value = S.precision; $('#f-verified').checked = S.verified; $('#sort').value = S.sort;
  document.documentElement.style.setProperty('--mk', S.mk);
}
function renderCategories() {
  const el = $('#categories'); el.innerHTML = '';
  for (const g of META.groups) {
    const h = document.createElement('div'); h.className = 'group-title'; h.textContent = g.name; el.append(h);
    for (const c of META.categories.filter(c => c.group === g.id)) {
      const all = ITEMS.filter(i => i.cat === c.id && passes(i, true));
      const done = all.filter(i => S.collected[i.id]).length;
      const d = document.createElement('div');
      d.className = 'cat' + (S.cats[c.id] ? '' : ' off'); d.tabIndex = 0; d.setAttribute('role', 'switch'); d.setAttribute('aria-checked', S.cats[c.id]);
      d.title = c.totalNote || '';
      d.innerHTML = `<span class="dot" style="background:${c.color}">${svg(c.icon)}</span><span class="name">${esc(c.name)}</span>
        <button class="only" title="Show only this category">only</button>
        <span class="count">${done}/${all.length}${c.reportedTotal ? ` · ~${c.reportedTotal}` : ''}</span>
        <span class="bar"><i style="width:${all.length ? done / all.length * 100 : 0}%;background:${c.color}"></i></span>`;
      const toggle = () => { S.cats[c.id] = !S.cats[c.id]; save(); render(); };
      d.addEventListener('click', e => { if (e.target.classList.contains('only')) { for (const k in S.cats) S.cats[k] = k === c.id; save(); render(); return; } toggle(); });
      d.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
      el.append(d);
    }
  }
}
function renderResults(list) {
  const ul = $('#results'); ul.innerHTML = '';
  $('#result-count').textContent = `(${list.length})`;
  const keyFn = { cat: i => CAT[i.cat].name, area: i => i.area || '~', az: () => '' }[S.sort];
  const sorted = [...list].sort((a, b) => keyFn(a).localeCompare(keyFn(b)) || a.title.localeCompare(b.title));
  if (!sorted.length) { ul.innerHTML = '<li class="hdr">Nothing matches these filters.</li>'; return; }
  let last = null, n = 0;
  for (const it of sorted) {
    const k = keyFn(it);
    if (S.sort !== 'az' && k !== last) { const h = document.createElement('li'); h.className = 'hdr'; h.textContent = k; ul.append(h); last = k; }
    const c = CAT[it.cat], li = document.createElement('li');
    li.className = (S.collected[it.id] ? 'done ' : '') + (openId === it.id ? 'sel' : '');
    li.style.animationDelay = Math.min(n++ * 18, 400) + 'ms';
    li.innerHTML = `<input type="checkbox" class="tick" ${S.collected[it.id] ? 'checked' : ''} aria-label="Collected">
      <span class="ico" style="background:${c.color}">${svg(c.icon)}</span>
      <span><div class="t">${esc(it.title)}</div><div class="s">${esc(it.area)}${precisionOf(it) === 'exact' ? ' · 📍 pinned' : it.region ? '' : ' · not placed'}</div></span>`;
    li.querySelector('input').addEventListener('click', e => { e.stopPropagation(); toggleCollected(it.id, e); });
    li.addEventListener('click', () => openItem(it.id));
    li.addEventListener('mouseenter', () => it.region && highlightBubble(it.region, true));
    li.addEventListener('mouseleave', () => it.region && highlightBubble(it.region, false));
    ul.append(li);
  }
}
function renderProgress() {
  const total = ITEMS.length, done = ITEMS.filter(i => S.collected[i.id]).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  $('#ring').style.strokeDashoffset = 94.25 * (1 - pct / 100);
  countTo($('#progress-text'), pct, '%');
  $('#btn-stats').title = `${done} of ${total} listed items collected. Click for stats`;
}
function countTo(el, to, suffix = '') {
  const from = parseInt(el.textContent) || 0; if (from === to || REDUCED) { el.textContent = to + suffix; return; }
  const t0 = performance.now(), dur = 600;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e) + suffix; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function render() {
  const list = visible();
  renderCategories(); renderResults(list); drawMap(list); renderProgress(); updateSpotlight();
  const un = list.filter(i => precisionOf(i) === 'unplaced').length;
  $('#unplaced-link').textContent = un ? `${un} not placed yet` : 'all listed items placed';
}

/* ---------- item drawer ---------- */
function openItem(id, fly = true) {
  const it = ITEMS.find(i => i.id === id); if (!it) return;
  openId = id; const c = CAT[it.cat], src = META.sources[it.source] || {}, p = posOf(it), prec = precisionOf(it);
  const region = it.region ? REGION[it.region].name : 'Unknown (help place it)';
  const extra = [];
  if (it.set) extra.push(['Card set', esc(it.set)]);
  if (it.count) extra.push(['Quantity', it.count]);
  if ('registerable' in it) extra.push(['Registerable', it.registerable === true ? 'Yes (verified)' : it.registerable === false ? 'No' : '<span class="badge">unknown, help verify</span>']);
  const body = $('#drawer-body');
  body.className = 'drawer-body-anim';
  body.innerHTML = `
    <div class="hero" style="--hero:${c.color}">
      <span class="chip" style="background:${c.color}">${svg(c.icon)}${esc(c.name)}</span>
      <h3>${esc(it.title)}</h3>
      <div class="badges">
        <span class="badge ${it.status}">${it.status === 'verified' ? '✔ verified in-game' : '● reported by one source'}</span>
        <span class="badge ${prec === 'exact' ? 'exact' : ''}">${prec === 'exact' ? (it.pos ? '📍 exact position' : '📍 your placement') : prec === 'region' ? '◎ region-level' : '○ not placed yet'}</span>
      </div>
    </div>
    <dl class="kv">
      <dt>Area</dt><dd>${esc(it.area)}</dd>
      <dt>Region</dt><dd>${esc(region)} ${it.regionBasis === 'inferred' ? '<span class="badge inferred" title="Region inferred from the area name; not stated by the source">inferred</span>' : ''}</dd>
      ${extra.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}
    </dl>
    <div class="hint">${esc(it.hint)}</div>
    <div class="photo">${it.photo ? `<img src="${esc(it.photo.src)}" alt="${esc(it.title)}" loading="lazy"><div>📷 ${esc(it.photo.credit)}</div>`
      : '📷 No photo yet. Photos are screenshots players took themselves, shared non-commercially.<br><a href="#" id="ph">Contribute one</a>'}</div>
    <div class="actions">
      <button class="btn wide ${S.collected[it.id] ? 'ok' : 'primary'}" id="d-col">${S.collected[it.id] ? '✔ Collected' : 'Mark as collected'}</button>
      <button class="btn" id="d-place">${p ? '↻ Re-place pin' : '📍 I know the spot'}</button>
      <button class="btn" id="d-link">🔗 Copy link</button>
      <a class="btn wide" target="_blank" rel="noopener" href="${issueURL('Correction: ' + it.title, `Item id: ${it.id}\n\nWhat is wrong / what you saw in-game:\n`, 'correction')}">⚑ Report a problem</a>
    </div>
    <div class="src">Source: ${src.url ? `<a href="${esc(src.url)}" target="_blank" rel="noopener nofollow">${esc(src.name)}</a>` : esc(src.name || 'community')}.
      Description written in our own words; facts credited to the source.${c.totalNote ? '<br>' + esc(c.totalNote) : ''}</div>`;
  $('#d-col').onclick = e => { toggleCollected(id, e); openItem(id, false); };
  $('#d-place').onclick = () => startPlacing(id);
  $('#d-link').onclick = () => { navigator.clipboard?.writeText(location.href.split('#')[0] + '#item=' + id); toast('Link copied'); };
  $('#ph') && ($('#ph').onclick = e => { e.preventDefault(); window.open(issueURL('Photo: ' + it.title, `Item id: ${it.id}\n\nAttach your own screenshot below. By submitting you confirm you captured it yourself and agree it may be shown on this non-commercial fan site. No story spoilers.\n`, 'photo'), '_blank', 'noopener'); });
  showDrawer(true);
  history.replaceState(null, '', '#item=' + id);
  $$('#results li').forEach(li => li.classList.remove('sel'));
  drawMap(visible());
  if (fly) {
    const pad = innerWidth > 900 ? 200 : 0;
    const go = (ll, z) => map.flyTo(map.unproject(map.project(ll, z).add([pad, 0]), z), z, { duration: REDUCED ? 0 : 1 });
    if (p) go(toLL(p), Math.max(map.getZoom(), 4));
    else if (it.region) {
      go(toLL(REGION[it.region].anchor), Math.max(map.getZoom(), 2.5));
      setTimeout(() => { highlightBubble(it.region, true); setTimeout(() => highlightBubble(it.region, false), 1400); }, REDUCED ? 0 : 900);
    }
  }
}
function showDrawer(on) {
  $('#drawer').classList.toggle('open', on);
  document.documentElement.style.setProperty('--drawer-w', on && innerWidth > 900 ? '402px' : '0px');
  document.body.classList.toggle('drawer-open', on);
  if (!on && openId !== null) { openId = null; history.replaceState(null, '', location.pathname + location.search); drawMap(visible()); }
}
function toggleCollected(id, ev) {
  const was = !!S.collected[id];
  if (was) delete S.collected[id]; else S.collected[id] = Date.now();
  save(); render();
  if (!was) {
    const r = ev?.target?.getBoundingClientRect?.();
    const it = ITEMS.find(i => i.id === id);
    burst(r ? r.left + r.width / 2 : innerWidth / 2, r ? r.top + r.height / 2 : innerHeight / 2, CAT[it.cat].color);
    if (ITEMS.filter(i => i.cat === it.cat).every(i => S.collected[i.id])) setTimeout(() => { toast(`🏆 Every listed ${CAT[it.cat].name.toLowerCase()} item collected!`); burst(innerWidth / 2, innerHeight / 3, '#ffc04a', 70); }, 300);
  }
}

/* ---------- fx ---------- */
function burst(x, y, color, n = 28) {
  if (REDUCED) return;
  const fx = $('#fx'), cols = [color, '#ffffff', '#ffc04a', '#ff4f86', '#3fd0e0'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = cols[i % cols.length];
    fx.append(p);
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120, rot = Math.random() * 720 - 360;
    p.animate([{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * v}px), calc(-50% + ${Math.sin(a) * v - 40}px)) rotate(${rot / 2}deg)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * v * 1.3}px), calc(-50% + ${Math.sin(a) * v + 90}px)) rotate(${rot}deg)`, opacity: 0 }],
      { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
  }
}
function toast(msg) { $$('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2100); }

/* ---------- placement & contributions ---------- */
function startPlacing(id) {
  placing = id; $('#place-name').textContent = ITEMS.find(i => i.id === id).title; $('#place-banner').hidden = false;
  $('#map').style.cursor = 'crosshair'; closeSidebar(); if (innerWidth <= 900) showDrawer(false);
}
function stopPlacing() { placing = null; $('#place-banner').hidden = true; $('#map').style.cursor = ''; }
function contributeDialog(it, p) {
  const basis = S.base === 'user' ? 'own full-map screenshot' : S.base === 'game' ? 'game map tiles' : 'illustrated map (approximate)';
  const snippet = JSON.stringify({ id: it.id, pos: p, placedOn: basis }, null, 1);
  dialog(`<h2>📍 Pin saved on your device</h2>
    <p>The pin for <b>${esc(it.title)}</b> is saved in this browser only. Want everyone to have it? Submit it for review. It's checked against an in-game screenshot before it goes live.</p>
    <textarea readonly>${esc(snippet)}</textarea>
    ${S.base === 'atlas' ? '<p class="muted">Placed on the illustrated map, so it is approximate. For an exact position, load your own full-map screenshot under Layers first.</p>' : ''}
    <p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary" target="_blank" rel="noopener" href="${issueURL('Location: ' + it.title, 'Proposed position:\n```json\n' + snippet + '\n```\nHow I verified it (attach a screenshot if possible):\n')}">Submit on GitHub</a>
    <button type="button" class="btn" id="unplace">Remove my pin</button></p>`);
  $('#unplace').onclick = () => { delete S.placed[it.id]; save(); render(); $('#dlg').close(); };
}

/* ---------- custom markers ---------- */
function addCustomDialog(p, existing) {
  const m = existing || { id: 'c' + Date.now().toString(36), x: p.x, y: p.y, title: '', note: '', color: '#ffffff' };
  dialog(`<h2>${existing ? 'Edit' : 'Add'} my marker</h2>
    <label>Title</label><input type="text" id="cm-t" maxlength="80" value="${esc(m.title)}" placeholder="e.g. Good parking spot">
    <label>Note</label><input type="text" id="cm-n" maxlength="300" value="${esc(m.note)}">
    <label>Color</label><input type="color" id="cm-c" value="${esc(m.color)}">
    <p class="muted">Personal markers are stored only in this browser (included in Settings → Export). Drag a marker to move it.</p>
    <p style="display:flex;gap:8px"><button type="button" class="btn primary" id="cm-save">Save</button> ${existing ? '<button type="button" class="btn" id="cm-del">Delete</button>' : ''}</p>`);
  $('#cm-t').focus();
  $('#cm-save').onclick = () => {
    m.title = $('#cm-t').value.trim() || 'My marker'; m.note = $('#cm-n').value.trim(); m.color = /^#[0-9a-f]{6}$/i.test($('#cm-c').value) ? $('#cm-c').value : '#ffffff';
    if (!existing) S.custom.push(m); save(); render(); $('#dlg').close(); toast('Marker saved');
  };
  existing && ($('#cm-del').onclick = () => { S.custom = S.custom.filter(x => x.id !== m.id); save(); render(); $('#dlg').close(); showDrawer(false); });
}
function openCustom(id) {
  const m = S.custom.find(x => x.id === id); if (!m) return;
  openId = null;
  const body = $('#drawer-body'); body.className = 'drawer-body-anim';
  body.innerHTML = `<div class="hero" style="--hero:${esc(m.color)}"><span class="chip" style="background:${esc(m.color)}">${svg('pin')}My marker</span><h3>${esc(m.title)}</h3></div>
    <div class="hint">${esc(m.note || 'No note.')}</div><p class="muted">Drag the pin on the map to move it.</p>
    <div class="actions"><button class="btn wide" id="cm-edit">Edit</button></div>`;
  $('#cm-edit').onclick = () => addCustomDialog(null, m);
  showDrawer(true);
}

/* ---------- search ---------- */
function searchItems(q) {
  const terms = norm(q).split(/\s+/).filter(Boolean); if (!terms.length) return [];
  return ITEMS.map(it => {
    const hay = norm([it.title, it.area, it.hint, it.set, CAT[it.cat].name, it.region && REGION[it.region].name].join(' '));
    if (!terms.every(t => hay.includes(t))) return null;
    const score = terms.reduce((s, t) => s + (norm(it.title).startsWith(t) ? 5 : norm(it.title).includes(t) ? 3 : 0) + (norm(it.area).includes(t) ? 1 : 0), 0);
    return { it, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 14).map(x => x.it);
}
function hl(text, q) {
  const n = norm(text), marks = new Array(text.length).fill(false);
  for (const t of norm(q).split(/\s+/).filter(x => x.length > 1)) { let i = n.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) marks[k] = true; i = n.indexOf(t, i + t.length); } }
  let out = '', open = false;
  for (let i = 0; i < text.length; i++) {
    if (marks[i] && !open) { out += '<mark>'; open = true; } else if (!marks[i] && open) { out += '</mark>'; open = false; }
    out += esc(text[i]);
  }
  return out + (open ? '</mark>' : '');
}
function initSearch() {
  const input = $('#search'), box = $('#search-results'); let act = 0, res = [];
  const draw = () => {
    if (!query) { box.hidden = true; return; }
    box.hidden = false;
    if (!res.length) { box.innerHTML = '<button disabled>No matches. Try an area, card set or category.</button>'; return; }
    box.innerHTML = res.map((it, i) => `<button role="option" class="${i === act ? 'active' : ''}" data-id="${esc(it.id)}">
      <span class="ico" style="background:${CAT[it.cat].color}">${svg(CAT[it.cat].icon)}</span><span>${hl(it.title, query)}</span><small>${hl(it.area, query)}</small></button>`).join('');
    box.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', () => { query = input.value.trim(); res = searchItems(query); act = 0; draw(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, res.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && res[act]) pick(res[act].id);
    else if (e.key === 'Escape') { input.value = ''; query = ''; res = []; draw(); input.blur(); }
  });
  box.addEventListener('mousedown', e => { const b = e.target.closest('button[data-id]'); if (b) { e.preventDefault(); pick(b.dataset.id); } });
  input.addEventListener('blur', () => setTimeout(() => box.hidden = true, 120));
  input.addEventListener('focus', () => { if (query) draw(); });
  const pick = id => {
    const it = ITEMS.find(i => i.id === id);
    if (!passes(it)) { S.cats[it.cat] = true; S.status = 'all'; S.region = ''; S.precision = ''; S.verified = false; save(); syncControls(); render(); }
    box.hidden = true; input.blur(); openItem(id);
  };
}

/* ---------- dialogs ---------- */
function dialog(html) { $('#dlg-body').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); }
function layersDialog() {
  const styles = [['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night'], ['vintage', 'Vintage'], ['mono', 'Mono']];
  const filt = { day: 'none', dusk: 'sepia(.25) saturate(1.25) hue-rotate(-12deg) brightness(.85)', night: 'brightness(.45) saturate(.6) contrast(1.2) sepia(.3) hue-rotate(185deg)', vintage: 'sepia(.75) saturate(.75)', mono: 'grayscale(1) contrast(1.15) brightness(.85)' };
  dialog(`<h2>Map layers & style</h2>
    <h3>Style</h3>
    <div class="styles">${styles.map(([k, n]) => `<button type="button" class="style-card ${S.style === k ? 'on' : ''}" data-s="${k}"><div class="thumb" style="filter:${filt[k]}"></div><span>${n}</span></button>`).join('')}</div>
    <h3>Base map</h3>
    <label class="switch" style="margin:6px 0"><input type="radio" name="base" value="atlas" ${S.base === 'atlas' ? 'checked' : ''}><i></i> Illustrated atlas (original artwork, approximate geography)</label>
    ${hasGameTiles ? `<label class="switch" style="margin:6px 0"><input type="radio" name="base" value="game" ${S.base === 'game' ? 'checked' : ''}><i></i> Game map tiles</label>` : ''}
    <label class="switch" style="margin:6px 0"><input type="radio" name="base" value="user" ${S.base === 'user' ? 'checked' : ''} ${userImage ? '' : 'disabled'}><i></i> My own map screenshot ${userImage ? '' : '<span class="muted">(load one below)</span>'}</label>
    <h3>Use your own full-map screenshot</h3>
    <p>Take a screenshot of the in-game pause-menu map zoomed all the way out, crop it to the whole map, and load it here. It stays <b>on your device only</b> and is never uploaded, so pins you place match the real game.</p>
    <input type="file" id="ly-file" accept="image/*">
    <label>Screenshot opacity</label><input type="range" id="ly-op" min="0.2" max="1" step="0.05" value="${S.baseOpacity}">
    ${userImage ? '<p><button type="button" class="btn" id="ly-rm">Remove my image</button></p>' : ''}
    <h3>Overlays</h3>
    <label class="switch" style="margin:6px 0"><input type="checkbox" id="ly-labels" ${S.labels ? 'checked' : ''}><i></i> Region labels</label>
    <label class="switch" style="margin:6px 0"><input type="checkbox" id="ly-mini" ${S.minimap ? 'checked' : ''}><i></i> Minimap</label>`);
  $$('.style-card').forEach(b => b.onclick = () => { S.style = b.dataset.s; save(); applyStyle(); $$('.style-card').forEach(x => x.classList.toggle('on', x === b)); });
  $$('input[name=base]').forEach(r => r.onchange = () => { S.base = r.value; save(); applyBase(); });
  $('#ly-file').onchange = e => { const f = e.target.files[0]; if (!f) return; if (!f.type.startsWith('image/')) return toast('Please choose an image'); S.base = 'user'; save(); setUserImage(f); layersDialog(); toast('Your map is loaded (local only)'); };
  $('#ly-op').oninput = e => { S.baseOpacity = +e.target.value; save(); userImage && userImage.setOpacity(S.baseOpacity); };
  $('#ly-rm') && ($('#ly-rm').onclick = () => { idb.del('mapImage'); if (userImage) map.removeLayer(userImage); userImage = null; S.base = 'atlas'; save(); applyBase(); layersDialog(); });
  $('#ly-labels').onchange = e => { S.labels = e.target.checked; save(); onZoom(); };
  $('#ly-mini').onchange = e => { S.minimap = e.target.checked; save(); $('#minimap-wrap').hidden = !S.minimap; if (S.minimap && !mini) initMinimap(); if (mini) setTimeout(() => { mini.invalidateSize(); mini.fitBounds(BOUNDS, { animate: false }); syncMini(); }, 30); };
}
function statsDialog() {
  const total = ITEMS.length, done = ITEMS.filter(i => S.collected[i.id]).length, placed = ITEMS.filter(i => precisionOf(i) === 'exact').length;
  dialog(`<h2>Your progress</h2>
    <div class="stat-grid"><div class="stat"><b>${done}</b><span>collected</span></div><div class="stat"><b>${total - done}</b><span>to find</span></div><div class="stat"><b>${placed}</b><span>pinned</span></div></div>
    ${META.categories.map(c => { const a = ITEMS.filter(i => i.cat === c.id), d = a.filter(i => S.collected[i.id]).length; return a.length ? `
      <div class="stat-row"><span class="dot" style="background:${c.color}">${svg(c.icon)}</span><div>${esc(c.name)}<div class="bar"><i data-w="${d / a.length * 100}" style="background:${c.color}"></i></div></div><small>${d}/${a.length}</small></div>` : ''; }).join('')}
    <p class="muted">Counts cover items listed on this map. Reported in-game totals are shown in the sidebar where known (unverified).</p>`);
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.stat-row .bar i').forEach(i => i.style.width = i.dataset.w + '%')));
}
function settingsDialog() {
  dialog(`<h2>Settings</h2>
    <label>Marker size (<span id="mk-v">${Math.round(S.mk * 100)}</span>%)</label><input type="range" id="st-mk" min="0.7" max="2" step="0.1" value="${S.mk}">
    <h3>Backup</h3>
    <p>Progress, filters and personal markers live in this browser. Export them to move to another device.</p>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="st-exp">⬇ Export</button> <label class="btn" style="margin:0">⬆ Import<input type="file" id="st-imp" accept="application/json" hidden></label></p>
    <h3>Reset</h3>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="st-reset">Reset collected progress</button> <button type="button" class="btn" id="st-rmc">Delete my markers</button> <button type="button" class="btn" id="st-rmp">Remove my placed pins</button></p>
    <h3>Shortcuts</h3>
    <p class="muted"><b>/</b> or <b>Ctrl K</b> search · <b>Esc</b> close · <b>C</b> toggle collected on the open item · <b>F</b> fit map · <b>N</b> cycle style · right-click (long-press on touch) the map to add your own marker.</p>`);
  $('#st-mk').oninput = e => { S.mk = +e.target.value; save(); syncControls(); render(); $('#mk-v').textContent = Math.round(S.mk * 100); };
  $('#st-exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'isolative-map', v: 1, state: S }, null, 1)], { type: 'application/json' })); a.download = 'isolative-map-backup.json'; a.click(); };
  $('#st-imp').onchange = async e => {
    try {
      const j = JSON.parse(await e.target.files[0].text()); if (j.app !== 'isolative-map' || typeof j.state !== 'object') throw 0;
      const st = j.state, clean = { ...defaults };
      for (const k of Object.keys(defaults)) if (k in st && typeof st[k] === typeof defaults[k] && !Array.isArray(defaults[k])) clean[k] = st[k];
      clean.custom = (Array.isArray(st.custom) ? st.custom : []).filter(m => m && typeof m.x === 'number' && typeof m.y === 'number')
        .map(m => ({ id: String(m.id).slice(0, 40), x: m.x, y: m.y, title: String(m.title || '').slice(0, 80), note: String(m.note || '').slice(0, 300), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#ffffff' }));
      clean.placed = Object.fromEntries(Object.entries(clean.placed || {}).filter(([, v]) => v && typeof v.x === 'number' && typeof v.y === 'number'));
      S = clean; save(); syncControls(); applyStyle(); render(); toast('Backup imported'); $('#dlg').close();
    } catch { toast('That file is not a valid backup'); }
  };
  $('#st-reset').onclick = () => { S.collected = {}; save(); render(); toast('Progress reset'); };
  $('#st-rmc').onclick = () => { S.custom = []; save(); render(); toast('Markers deleted'); };
  $('#st-rmp').onclick = () => { S.placed = {}; save(); render(); toast('Placed pins removed'); };
}
function aboutDialog() {
  const srcs = Object.values(META.sources).filter(s => s.url).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.name)}</a></li>`).join('');
  dialog(`<h2>About Isolative Map</h2>
    <p>A free, open-source, <b>unofficial</b> fan companion map for Grand Theft Auto VI. No ads, no tracking, no accounts, no paywall.</p>
    <h3>Not affiliated</h3>
    <p>This site is not made, endorsed or sponsored by Rockstar Games or Take-Two Interactive. "Grand Theft Auto", "GTA", "Rockstar Games" and in-game names are trademarks or copyrighted material of their respective owners, used only to describe the game this guide is about.</p>
    <h3>What is (and isn't) here</h3>
    <ul><li>The base map is <b>original, procedurally generated artwork</b>. It is not the in-game map, and its geography is approximate.</li>
    <li>No game textures, map tiles, logos, music or extracted files are hosted.</li>
    <li>Item descriptions are written in our own words, with facts credited to their sources.</li>
    <li>Every entry shows whether it is <b>reported</b> or <b>verified in-game</b>, and how precise its position is.</li>
    <li>Photos, when present, are screenshots players took themselves, shared non-commercially under <a href="https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz" target="_blank" rel="noopener">Rockstar's policy on posting copyrighted material</a>. No story spoilers.</li></ul>
    <h3>Sources</h3><ul>${srcs}</ul>
    <h3>Contribute or request removal</h3>
    <p>Found an exact spot or a mistake, or own something here you want removed? <a href="https://github.com/${CONFIG.repo}/issues" target="_blank" rel="noopener">Open an issue on GitHub</a>. Removal requests are honoured promptly.</p>
    <p class="muted">Code: MIT. Data: CC BY 4.0. Data version ${esc(META.dataVersion)}.</p>`);
}

/* ---------- mobile sidebar ---------- */
const openSidebar = () => { if (innerWidth <= 900) $('#sidebar').classList.add('open'); };
const closeSidebar = () => $('#sidebar').classList.remove('open');

/* ---------- wire up ---------- */
function bind() {
  $$('#seg-status button').forEach(b => b.onclick = () => { S.status = b.dataset.v; save(); syncControls(); render(); });
  const fr = $('#f-region'); META.regions.forEach(r => fr.add(new Option(r.name, r.id)));
  fr.onchange = () => { const v = fr.value; if (v) { S.region = ''; focusRegion(v); } else focusRegion(S.region); };
  $('#f-precision').onchange = e => { S.precision = e.target.value; save(); render(); };
  $('#f-verified').onchange = e => { S.verified = e.target.checked; save(); render(); };
  $('#f-reset').onclick = () => { Object.assign(S, { status: 'all', region: '', precision: '', verified: false }); for (const k in S.cats) S.cats[k] = true; save(); syncControls(); render(); map.flyToBounds(BOUNDS, { duration: REDUCED ? 0 : .9, padding: [20, 20] }); };
  $('#sort').onchange = e => { S.sort = e.target.value; save(); render(); };
  $('#unplaced-link').onclick = () => { S.precision = 'unplaced'; save(); syncControls(); render(); openSidebar(); };
  $('#cat-all').onclick = () => { for (const k in S.cats) S.cats[k] = true; save(); render(); };
  $('#cat-none').onclick = () => { for (const k in S.cats) S.cats[k] = false; save(); render(); };
  $('#drawer-close').onclick = () => showDrawer(false);
  $('#place-cancel').onclick = stopPlacing;
  $('#btn-layers').onclick = layersDialog;
  $('#btn-settings').onclick = settingsDialog;
  $('#btn-about').onclick = aboutDialog;
  $('#btn-stats').onclick = statsDialog;
  $('#btn-sidebar').onclick = () => $('#sidebar').classList.toggle('open');
  map.on('click', () => { if (!placing) closeSidebar(); });
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); $('#search').focus(); $('#search').select(); return; }
    if (typing || $('#dlg').open) return;
    if (e.key === 'Escape') { if (placing) stopPlacing(); else showDrawer(false); closeSidebar(); }
    else if (e.key === 'c' && openId) { toggleCollected(openId, { target: $('#d-col') }); openItem(openId, false); }
    else if (e.key === 'f') map.flyToBounds(BOUNDS, { duration: REDUCED ? 0 : .9, padding: [20, 20] });
    else if (e.key === 'n') { const st = ['day', 'dusk', 'night', 'vintage', 'mono']; S.style = st[(st.indexOf(S.style) + 1) % st.length]; save(); applyStyle(); toast('Style: ' + S.style); }
  });
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('resize', () => { if ($('#drawer').classList.contains('open')) showDrawer(true); });
}
function fromHash() { const m = location.hash.match(/item=([\w-]+)/); if (m && ITEMS.some(i => i.id === m[1])) { openItem(m[1]); return true; } return false; }

(async () => {
  try { await load(); }
  catch (e) { $('.splash-sub').textContent = 'Could not load map data: ' + e.message; return; }
  initMap(); bind(); syncControls(); initSearch();
  splash(80);
  await new Promise(r => { let done = false; const fin = () => { if (!done) { done = true; r(); } }; (map.hasLayer(atlasLayer) ? atlasLayer : gameLayer).once('load', fin); setTimeout(fin, 2500); });
  splash(100);
  await sleep(REDUCED ? 0 : 250);
  document.body.classList.remove('booting');
  initMinimap();
  render();
  if (!fromHash()) {
    if (S.region && GEO[S.region]) map.flyToBounds(L.latLngBounds(GEO[S.region].flat().map(toLL)), { padding: [80, 80], duration: REDUCED ? 0 : 1.6, maxZoom: 4 });
    else map.flyToBounds(BOUNDS, { padding: innerWidth > 900 ? [30, 30] : [6, 6], paddingTopLeft: innerWidth > 900 ? [360, 20] : [6, 6], duration: REDUCED ? 0 : 1.6 });
  }
})();
})();
