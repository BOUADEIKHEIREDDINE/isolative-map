/* Isolative Map — unofficial GTA VI companion map. Original code, MIT licensed. */
(() => {
'use strict';

const CONFIG = {
  repo: 'BOUADEIKHEIREDDINE/isolative-map',
  storeKey: 'imap.v1',
  size: 1000,
};

/* ---------- tiny helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const toLL = p => [CONFIG.size - p.y, p.x];
const fromLL = ll => ({ x: Math.round(ll.lng * 10) / 10, y: Math.round((CONFIG.size - ll.lat) * 10) / 10 });
const issueURL = (title, body, labels = 'location') =>
  `https://github.com/${CONFIG.repo}/issues/new?labels=${encodeURIComponent(labels)}&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

/* Original minimal glyphs (24x24 viewBox). */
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
const defaults = { collected: {}, cats: {}, status: 'all', region: '', precision: '', verified: false, sort: 'cat', mk: 1, custom: [], placed: {}, baseOpacity: 1, base: 'schematic' };
let S;
try { S = Object.assign({}, defaults, JSON.parse(localStorage.getItem(CONFIG.storeKey) || '{}')); } catch { S = { ...defaults }; }
const save = () => { try { localStorage.setItem(CONFIG.storeKey, JSON.stringify(S)); } catch {} };

let META, ITEMS = [], CAT = {}, REGION = {}, map, schematic, userImage, pinLayer, regionLayer, customLayer;
let placing = null, openId = null, query = '';

/* ---------- IndexedDB for the user's own (local-only) map image ---------- */
const idb = (() => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('imap', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('blobs', mode); const q = fn(t.objectStore('blobs')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)) };
})();

/* ---------- data ---------- */
async function load() {
  const [meta, items] = await Promise.all(['data/meta.json', 'data/items.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })));
  META = meta; ITEMS = items.items;
  meta.categories.forEach(c => { CAT[c.id] = c; if (!(c.id in S.cats)) S.cats[c.id] = true; });
  meta.regions.forEach(r => REGION[r.id] = r);
}
const posOf = it => it.pos || S.placed[it.id] || null;
const precisionOf = it => it.pos ? 'exact' : S.placed[it.id] ? 'exact' : it.region ? 'region' : 'unplaced';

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
function initMap() {
  const b = [[0, 0], [CONFIG.size, CONFIG.size]];
  map = L.map('map', { crs: L.CRS.Simple, minZoom: -1.5, maxZoom: 3, zoomSnap: 0.25, zoomDelta: 0.5, maxBounds: [[-300, -300], [1300, 1300]], attributionControl: true, zoomControl: false });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix('').addAttribution('Original schematic · fan-made · <a href="#" data-about>not affiliated with Rockstar Games</a>');
  schematic = L.imageOverlay('img/leonida-schematic.svg', b).addTo(map);
  map.fitBounds(b);
  regionLayer = L.layerGroup().addTo(map);
  pinLayer = L.layerGroup().addTo(map);
  customLayer = L.layerGroup().addTo(map);

  map.on('click', e => {
    if (!placing) return;
    const p = fromLL(e.latlng);
    if (p.x < 0 || p.y < 0 || p.x > CONFIG.size || p.y > CONFIG.size) return;
    const it = ITEMS.find(i => i.id === placing);
    S.placed[it.id] = p; S.cats[it.cat] = true; S.precision = ''; save(); syncControls(); stopPlacing(); render(); openItem(it.id, false);
    contributeDialog(it, p);
  });
  map.on('contextmenu', e => addCustomDialog(fromLL(e.latlng)));
  document.addEventListener('click', e => { if (e.target.matches('[data-about]')) { e.preventDefault(); aboutDialog(); } });
  restoreUserImage();
}

async function restoreUserImage() {
  try {
    const blob = await idb.get('mapImage');
    if (blob) setUserImage(blob, false);
  } catch {}
}
function setUserImage(blob, persist = true) {
  if (userImage) { map.removeLayer(userImage); URL.revokeObjectURL(userImage._url); }
  const url = URL.createObjectURL(blob);
  userImage = L.imageOverlay(url, [[0, 0], [CONFIG.size, CONFIG.size]], { opacity: S.baseOpacity });
  if (S.base === 'user') { userImage.addTo(map); userImage.bringToBack(); map.removeLayer(schematic); }
  if (persist) idb.set('mapImage', blob).catch(() => toast('Could not save image locally'));
}
function applyBase() {
  if (S.base === 'user' && userImage) { map.removeLayer(schematic); userImage.addTo(map).bringToBack(); userImage.setOpacity(S.baseOpacity); }
  else { if (userImage) map.removeLayer(userImage); schematic.addTo(map).bringToBack(); }
}

function pinIcon(color, icon, done, cls = '') {
  return L.divIcon({ className: '', iconSize: [28 * S.mk, 28 * S.mk], iconAnchor: [14 * S.mk, 28 * S.mk * 1.2],
    html: `<div class="pin ${done ? 'done' : ''} ${cls}" style="background:${color}">${svg(icon)}</div>` });
}

function drawMap(list) {
  pinLayer.clearLayers(); regionLayer.clearLayers(); customLayer.clearLayers();
  const byRegion = {};
  for (const it of list) {
    const p = posOf(it), c = CAT[it.cat];
    if (p) {
      L.marker(toLL(p), { icon: pinIcon(c.color, c.icon, S.collected[it.id]), title: it.title, keyboard: true })
        .on('click', () => openItem(it.id)).addTo(pinLayer);
    } else if (it.region) (byRegion[it.region] ||= []).push(it);
  }
  for (const [rid, arr] of Object.entries(byRegion)) {
    const r = REGION[rid]; if (!r) continue;
    const cats = [...new Set(arr.map(i => i.cat))].slice(0, 6);
    const done = arr.filter(i => S.collected[i.id]).length;
    const html = `<div class="bubble" title="${esc(r.name)}: ${arr.length} listed items (approximate area)"><span class="n">${arr.length}</span>
      <span>${esc(r.name)}<br><small>${done}/${arr.length} found · approx.</small></span>
      <span class="dots">${cats.map(c => `<i style="background:${CAT[c].color}"></i>`).join('')}</span></div>`;
    L.marker(toLL(r.anchor), { icon: L.divIcon({ className: 'region-icon', html, iconSize: [0, 0] }), keyboard: true, title: r.name })
      .on('click', () => { S.region = rid; save(); syncControls(); render(); openSidebar(); })
      .addTo(regionLayer);
  }
  for (const m of S.custom) {
    L.marker(toLL(m), { icon: pinIcon(m.color || '#ffffff', 'pin', false, 'custom'), draggable: true, title: m.title })
      .on('click', () => openCustom(m.id))
      .on('dragend', e => { Object.assign(m, fromLL(e.target.getLatLng())); save(); })
      .addTo(customLayer);
  }
}

/* ---------- sidebar ---------- */
function syncControls() {
  $$('#seg-status button').forEach(b => b.classList.toggle('on', b.dataset.v === S.status));
  $('#f-region').value = S.region; $('#f-precision').value = S.precision; $('#f-verified').checked = S.verified; $('#sort').value = S.sort;
  document.documentElement.style.setProperty('--mk', S.mk);
}

function renderCategories() {
  const el = $('#categories'); el.innerHTML = '';
  for (const g of META.groups) {
    const cats = META.categories.filter(c => c.group === g.id);
    const h = document.createElement('div'); h.className = 'group-title';
    h.innerHTML = `<span>${esc(g.name)}</span>`; el.append(h);
    for (const c of cats) {
      const all = ITEMS.filter(i => i.cat === c.id && passes(i, true));
      const done = all.filter(i => S.collected[i.id]).length;
      const d = document.createElement('div');
      d.className = 'cat' + (S.cats[c.id] ? '' : ' off'); d.tabIndex = 0; d.setAttribute('role', 'switch'); d.setAttribute('aria-checked', S.cats[c.id]);
      d.title = c.totalNote || '';
      d.innerHTML = `<span class="dot" style="background:${c.color}">${svg(c.icon)}</span><span class="name">${esc(c.name)}</span>
        <button class="only" title="Show only this">only</button>
        <span class="count">${done}/${all.length}${c.reportedTotal ? ` <span title="Reported in-game total (unverified)">of ~${c.reportedTotal}</span>` : ''}</span>`;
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
  const sorted = [...list];
  const keyFn = { cat: i => CAT[i.cat].name, area: i => i.area || '~', az: () => '' }[S.sort];
  sorted.sort((a, b) => keyFn(a).localeCompare(keyFn(b)) || a.title.localeCompare(b.title));
  let last = null;
  if (!sorted.length) { ul.innerHTML = '<li class="hdr">Nothing matches these filters.</li>'; return; }
  for (const it of sorted) {
    const k = keyFn(it);
    if (S.sort !== 'az' && k !== last) { const h = document.createElement('li'); h.className = 'hdr'; h.textContent = k; ul.append(h); last = k; }
    const li = document.createElement('li');
    li.className = (S.collected[it.id] ? 'done ' : '') + (openId === it.id ? 'sel' : '');
    li.innerHTML = `<input type="checkbox" ${S.collected[it.id] ? 'checked' : ''} aria-label="Collected">
      <span class="dot" style="background:${CAT[it.cat].color}"></span>
      <span><div class="t">${esc(it.title)}</div><div class="s">${esc(it.area)}${precisionOf(it) === 'exact' ? ' · 📍' : ''}</div></span>`;
    li.querySelector('input').addEventListener('click', e => { e.stopPropagation(); toggleCollected(it.id); });
    li.addEventListener('click', () => openItem(it.id));
    ul.append(li);
  }
}

function renderProgress() {
  const total = ITEMS.length, done = ITEMS.filter(i => S.collected[i.id]).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  $('#ring').style.strokeDashoffset = 94.25 * (1 - pct / 100);
  $('#progress-text').textContent = pct + '%';
  $('.progress').title = `${done} of ${total} listed items collected`;
}

function render() {
  const list = visible();
  renderCategories(); renderResults(list); drawMap(list); renderProgress();
  const un = list.filter(i => precisionOf(i) === 'unplaced').length;
  $('#unplaced-link').textContent = un ? `${un} not placed yet — list them` : '';
}

/* ---------- item drawer ---------- */
function openItem(id, fly = true) {
  const it = ITEMS.find(i => i.id === id); if (!it) return;
  openId = id; const c = CAT[it.cat], src = META.sources[it.source] || {}, p = posOf(it), prec = precisionOf(it);
  const region = it.region ? REGION[it.region].name : 'Not yet placed';
  const extra = [];
  if (it.set) extra.push(['Card set', esc(it.set)]);
  if (it.count) extra.push(['Quantity', it.count]);
  if ('registerable' in it) extra.push(['Registerable', it.registerable === true ? 'Yes (verified)' : it.registerable === false ? 'No' : '<span class="badge">unknown — help verify</span>']);
  $('#drawer-body').innerHTML = `
    <span class="chip" style="background:${c.color}">${svg(c.icon)}${esc(c.name)}</span>
    <h3>${esc(it.title)}</h3>
    <span class="badge ${it.status}">${it.status === 'verified' ? '✔ verified in-game' : '● reported by one source'}</span>
    <span class="badge ${prec === 'exact' ? 'exact' : ''}">${prec === 'exact' ? (it.pos ? 'exact position' : 'your placement') : prec === 'region' ? 'region-level' : 'not placed yet'}</span>
    <dl class="kv">
      <dt>Area</dt><dd>${esc(it.area)}</dd>
      <dt>Region</dt><dd>${esc(region)} ${it.regionBasis === 'inferred' ? '<span class="badge inferred" title="Region inferred from the area name; not stated by the source">inferred</span>' : ''}</dd>
      ${extra.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}
    </dl>
    <div class="hint">${esc(it.hint)}</div>
    <div class="photo">${it.photo ? `<img src="${esc(it.photo.src)}" alt="${esc(it.title)}" loading="lazy"><div>📷 ${esc(it.photo.credit)}</div>`
      : 'No photo yet. Photos are player-captured screenshots shared non-commercially. <a href="#" id="ph">Contribute one</a>.'}</div>
    <div class="actions">
      <button class="btn ${S.collected[it.id] ? 'ok' : 'primary'}" id="d-col">${S.collected[it.id] ? '✔ Collected' : 'Mark collected'}</button>
      <button class="btn" id="d-place">${p ? 'Re-place pin' : '📍 I know the exact spot'}</button>
      <button class="btn" id="d-link">Copy link</button>
      <a class="btn" target="_blank" rel="noopener" href="${issueURL('Correction: ' + it.title, `Item id: ${it.id}\n\nWhat is wrong / what you saw in-game:\n`, 'correction')}">Report a problem</a>
    </div>
    <div class="src">Source: ${src.url ? `<a href="${esc(src.url)}" target="_blank" rel="noopener nofollow">${esc(src.name)}</a>` : esc(src.name || 'community')}.
      Description paraphrased; facts credited to the source. ${c.totalNote ? '<br>' + esc(c.totalNote) : ''}</div>`;
  $('#d-col').onclick = () => { toggleCollected(id); openItem(id, false); };
  $('#d-place').onclick = () => startPlacing(id);
  $('#d-link').onclick = () => { navigator.clipboard?.writeText(location.href.split('#')[0] + '#item=' + id); toast('Link copied'); };
  $('#ph') && ($('#ph').onclick = e => { e.preventDefault(); window.open(issueURL('Photo: ' + it.title, `Item id: ${it.id}\n\nAttach your own screenshot below. By submitting you confirm you captured it yourself and agree it may be shown on this non-commercial fan site.\n`, 'photo'), '_blank', 'noopener'); });
  showDrawer(true);
  history.replaceState(null, '', '#item=' + id);
  if (fly) {
    if (p) map.flyTo(toLL(p), Math.max(map.getZoom(), 1.5), { duration: .6 });
    else if (it.region) map.flyTo(toLL(REGION[it.region].anchor), Math.max(map.getZoom(), 0), { duration: .6 });
  }
  $$('#results li').forEach(li => li.classList.remove('sel'));
}
function showDrawer(on) {
  $('#drawer').hidden = !on;
  if (!on) { openId = null; history.replaceState(null, '', location.pathname + location.search); }
  setTimeout(() => map.invalidateSize(), 50);
}
function toggleCollected(id) { if (S.collected[id]) delete S.collected[id]; else S.collected[id] = Date.now(); save(); render(); }

/* ---------- contribution placement ---------- */
function startPlacing(id) {
  placing = id; const it = ITEMS.find(i => i.id === id);
  $('#place-name').textContent = it.title; $('#place-banner').hidden = false;
  $('#map').style.cursor = 'crosshair'; closeSidebar();
}
function stopPlacing() { placing = null; $('#place-banner').hidden = true; $('#map').style.cursor = ''; }
function contributeDialog(it, p) {
  const snippet = JSON.stringify({ id: it.id, pos: p, base: S.base === 'user' ? 'full in-game map screenshot' : 'schematic (approximate)' }, null, 1);
  dialog(`<h2>Saved on your device</h2>
    <p>The pin for <b>${esc(it.title)}</b> is saved in this browser only. Want everyone to have it? Send it for review. It will be checked against an in-game screenshot before it's published.</p>
    <textarea readonly>${esc(snippet)}</textarea>
    ${S.base !== 'user' ? '<p class="muted">Heads-up: you placed this on the schematic map, so it is approximate. For an exact position, load a full-map screenshot under ◧ Layers.</p>' : ''}
    <p><a class="btn primary" target="_blank" rel="noopener" href="${issueURL('Location: ' + it.title, 'Proposed position:\n```json\n' + snippet + '\n```\nHow I verified it (and screenshot if possible):\n')}">Submit on GitHub</a>
    <button type="button" class="btn" id="unplace">Remove my pin</button></p>`);
  $('#unplace').onclick = () => { delete S.placed[it.id]; save(); render(); $('#dlg').close(); };
}

/* ---------- custom markers ---------- */
function addCustomDialog(p, existing) {
  const m = existing || { id: 'c' + Date.now().toString(36), x: p.x, y: p.y, title: '', note: '', color: '#ffffff' };
  dialog(`<h2>${existing ? 'Edit' : 'Add'} my marker</h2>
    <label>Title</label><input type="text" id="cm-t" maxlength="80" value="${esc(m.title)}" placeholder="e.g. Good parking spot">
    <label>Note</label><input type="text" id="cm-n" maxlength="300" value="${esc(m.note)}">
    <div class="grid2"><div><label>Color</label><input type="color" id="cm-c" value="${esc(m.color)}"></div></div>
    <p class="muted">Personal markers are stored only in this browser (include them in Settings → Export).</p>
    <p><button type="button" class="btn primary" id="cm-save">Save</button> ${existing ? '<button type="button" class="btn" id="cm-del">Delete</button>' : ''}</p>`);
  $('#cm-t').focus();
  $('#cm-save').onclick = () => {
    m.title = $('#cm-t').value.trim() || 'My marker'; m.note = $('#cm-n').value.trim(); m.color = $('#cm-c').value;
    if (!existing) S.custom.push(m); save(); render(); $('#dlg').close();
  };
  existing && ($('#cm-del').onclick = () => { S.custom = S.custom.filter(x => x.id !== m.id); save(); render(); $('#dlg').close(); showDrawer(false); });
}
function openCustom(id) {
  const m = S.custom.find(x => x.id === id); if (!m) return;
  openId = null;
  $('#drawer-body').innerHTML = `<span class="chip" style="background:${esc(m.color)}">${svg('pin')}My marker</span><h3>${esc(m.title)}</h3>
    <div class="hint">${esc(m.note || 'No note.')}</div><p class="muted">Drag the pin on the map to move it.</p>
    <div class="actions"><button class="btn" id="cm-edit">Edit</button></div>`;
  $('#cm-edit').onclick = () => addCustomDialog(null, m);
  showDrawer(true);
}

/* ---------- search ---------- */
function searchItems(q) {
  const terms = norm(q).split(/\s+/).filter(Boolean); if (!terms.length) return [];
  return ITEMS.map(it => {
    const hay = norm([it.title, it.area, it.hint, it.set, CAT[it.cat].name, it.region && REGION[it.region].name].join(' '));
    if (!terms.every(t => hay.includes(t))) return null;
    const score = terms.reduce((s, t) => s + (norm(it.title).includes(t) ? 3 : 0) + (norm(it.area).includes(t) ? 1 : 0), 0);
    return { it, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 12).map(x => x.it);
}
function initSearch() {
  const input = $('#search'), box = $('#search-results'); let act = 0, res = [];
  const draw = () => {
    if (!res.length) { box.hidden = !query; box.innerHTML = query ? '<button disabled>No matches</button>' : ''; return; }
    box.hidden = false;
    box.innerHTML = res.map((it, i) => `<button role="option" class="${i === act ? 'active' : ''}" data-id="${esc(it.id)}">
      <span class="dot" style="width:10px;height:10px;border-radius:50%;background:${CAT[it.cat].color}"></span>${esc(it.title)}<small>${esc(it.area)}</small></button>`).join('');
  };
  input.addEventListener('input', () => { query = input.value.trim(); res = searchItems(query); act = 0; draw(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { act = Math.min(act + 1, res.length - 1); draw(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
    else if (e.key === 'Enter' && res[act]) { pick(res[act].id); }
    else if (e.key === 'Escape') { input.value = ''; query = ''; res = []; draw(); input.blur(); }
  });
  box.addEventListener('mousedown', e => { const b = e.target.closest('button[data-id]'); if (b) { e.preventDefault(); pick(b.dataset.id); } });
  input.addEventListener('blur', () => setTimeout(() => box.hidden = true, 120));
  input.addEventListener('focus', () => { if (res.length) box.hidden = false; });
  const pick = id => {
    const it = ITEMS.find(i => i.id === id);
    if (!passes(it)) { S.cats[it.cat] = true; S.status = 'all'; S.region = ''; S.precision = ''; S.verified = false; save(); syncControls(); render(); }
    box.hidden = true; input.blur(); openItem(id);
  };
}

/* ---------- dialogs ---------- */
function dialog(html) { $('#dlg-body').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); }
function toast(msg) {
  const t = document.createElement('div'); t.textContent = msg;
  Object.assign(t.style, { position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', background: '#142736', border: '1px solid #1f3647', padding: '10px 16px', borderRadius: '10px', zIndex: 3000 });
  document.body.append(t); setTimeout(() => t.remove(), 1800);
}
function layersDialog() {
  dialog(`<h2>Map layers</h2>
    <label class="check"><input type="radio" name="base" value="schematic" ${S.base !== 'user' ? 'checked' : ''}> Schematic (original artwork, approximate)</label>
    <label class="check"><input type="radio" name="base" value="user" ${S.base === 'user' ? 'checked' : ''} ${userImage ? '' : 'disabled'}> My own map screenshot ${userImage ? '' : '<span class="muted">(load one below)</span>'}</label>
    <h3>Use your own full-map screenshot</h3>
    <p>Take a screenshot of the in-game pause-menu map zoomed all the way out, crop it to the full map, and load it here. It stays <b>on your device only</b> (never uploaded), so pins you place line up with the real game.</p>
    <input type="file" id="ly-file" accept="image/*">
    <label>Opacity</label><input type="range" id="ly-op" min="0.2" max="1" step="0.05" value="${S.baseOpacity}">
    ${userImage ? '<p><button type="button" class="btn" id="ly-rm">Remove my image</button></p>' : ''}`);
  $$('input[name=base]').forEach(r => r.onchange = () => { S.base = r.value; save(); applyBase(); });
  $('#ly-file').onchange = e => { const f = e.target.files[0]; if (!f) return; S.base = 'user'; save(); setUserImage(f); applyBase(); layersDialog(); };
  $('#ly-op').oninput = e => { S.baseOpacity = +e.target.value; save(); userImage && userImage.setOpacity(S.baseOpacity); };
  $('#ly-rm') && ($('#ly-rm').onclick = () => { idb.del('mapImage'); map.removeLayer(userImage); userImage = null; S.base = 'schematic'; save(); applyBase(); layersDialog(); });
}
function settingsDialog() {
  dialog(`<h2>Settings</h2>
    <label>Marker size (${Math.round(S.mk * 100)}%)</label><input type="range" id="st-mk" min="0.7" max="2" step="0.1" value="${S.mk}">
    <h3>Backup</h3>
    <p>Progress, filters and personal markers live in this browser. Export them to move to another device.</p>
    <p><button type="button" class="btn" id="st-exp">Export</button> <label class="btn" style="display:inline-block;margin:0">Import<input type="file" id="st-imp" accept="application/json" hidden></label></p>
    <h3>Reset</h3>
    <p><button type="button" class="btn" id="st-reset">Reset collected progress</button> <button type="button" class="btn" id="st-rmc">Delete my markers</button></p>
    <p class="muted">Tips: <b>/</b> search · <b>Esc</b> close · right-click (long-press) the map to add a marker.</p>`);
  $('#st-mk').oninput = e => { S.mk = +e.target.value; save(); syncControls(); render(); e.target.previousElementSibling.textContent = `Marker size (${Math.round(S.mk * 100)}%)`; };
  $('#st-exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'isolative-map', v: 1, state: S }, null, 1)], { type: 'application/json' })); a.download = 'isolative-map-backup.json'; a.click(); };
  $('#st-imp').onchange = async e => {
    try {
      const j = JSON.parse(await e.target.files[0].text()); if (j.app !== 'isolative-map' || typeof j.state !== 'object') throw 0;
      const st = j.state, clean = { ...defaults };
      for (const k of Object.keys(defaults)) if (k in st && typeof st[k] === typeof defaults[k]) clean[k] = st[k];
      clean.custom = (Array.isArray(st.custom) ? st.custom : []).filter(m => m && typeof m.x === 'number' && typeof m.y === 'number')
        .map(m => ({ id: String(m.id).slice(0, 40), x: m.x, y: m.y, title: String(m.title || '').slice(0, 80), note: String(m.note || '').slice(0, 300), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#ffffff' }));
      S = clean; save(); syncControls(); render(); toast('Imported'); $('#dlg').close();
    } catch { toast('That file is not a valid backup'); }
  };
  $('#st-reset').onclick = () => { S.collected = {}; save(); render(); toast('Progress reset'); };
  $('#st-rmc').onclick = () => { S.custom = []; save(); render(); toast('Markers deleted'); };
}
function aboutDialog() {
  const srcs = Object.values(META.sources).filter(s => s.url).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.name)}</a></li>`).join('');
  dialog(`<h2>About Isolative Map</h2>
    <p>A free, open-source, <b>unofficial</b> fan companion map for Grand Theft Auto VI. No ads, no tracking, no accounts, no paywall.</p>
    <h3>Not affiliated</h3>
    <p>This site is not made, endorsed or sponsored by Rockstar Games or Take-Two Interactive. "Grand Theft Auto", "GTA", "Rockstar Games" and the in-game names referenced here are trademarks or copyrights of their respective owners and are used only to describe the game this guide is about.</p>
    <h3>What is (and isn't) here</h3>
    <ul><li>The base map is <b>original schematic artwork</b>, not the in-game map, and is not to scale.</li>
    <li>No game textures, map tiles, logos, music or ripped assets are used.</li>
    <li>Item descriptions are written in our own words. Facts are credited to their sources.</li>
    <li>Each entry shows whether it is <b>reported</b> (one source) or <b>verified in-game</b>, and how precise its position is.</li>
    <li>Photos, when present, are screenshots players took themselves, shared non-commercially under <a href="https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz" target="_blank" rel="noopener">Rockstar's policy on posting copyrighted material</a>. Story spoilers are not allowed.</li></ul>
    <h3>Sources</h3><ul>${srcs}</ul>
    <h3>Contribute or request removal</h3>
    <p>Found an exact spot, a mistake, or own something here you want removed? <a href="https://github.com/${CONFIG.repo}/issues" target="_blank" rel="noopener">Open an issue on GitHub</a>. Removal requests are honoured promptly.</p>
    <p class="muted">Code: MIT licence. Data: CC BY 4.0. Data version ${esc(META.dataVersion)}.</p>`);
}

/* ---------- mobile sidebar ---------- */
const openSidebar = () => $('#sidebar').classList.add('open');
const closeSidebar = () => $('#sidebar').classList.remove('open');

/* ---------- wire up ---------- */
function bind() {
  $$('#seg-status button').forEach(b => b.onclick = () => { S.status = b.dataset.v; save(); syncControls(); render(); });
  const fr = $('#f-region'); META.regions.forEach(r => fr.add(new Option(r.name, r.id)));
  fr.onchange = () => { S.region = fr.value; save(); render(); };
  $('#f-precision').onchange = e => { S.precision = e.target.value; save(); render(); };
  $('#f-verified').onchange = e => { S.verified = e.target.checked; save(); render(); };
  $('#sort').onchange = e => { S.sort = e.target.value; save(); render(); };
  $('#unplaced-link').onclick = () => { S.precision = 'unplaced'; save(); syncControls(); render(); openSidebar(); };
  $('#cat-all').onclick = () => { for (const k in S.cats) S.cats[k] = true; save(); render(); };
  $('#cat-none').onclick = () => { for (const k in S.cats) S.cats[k] = false; save(); render(); };
  $('#drawer-close').onclick = () => showDrawer(false);
  $('#place-cancel').onclick = stopPlacing;
  $('#btn-layers').onclick = layersDialog;
  $('#btn-settings').onclick = settingsDialog;
  $('#btn-about').onclick = aboutDialog;
  $('#btn-sidebar').onclick = () => $('#sidebar').classList.toggle('open');
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); $('#search').focus(); }
    else if (e.key === 'Escape' && !typing && !$('#dlg').open) { if (placing) stopPlacing(); else showDrawer(false); closeSidebar(); }
    else if (e.key === 'c' && !typing && openId && !$('#dlg').open) { toggleCollected(openId); openItem(openId, false); }
  });
  window.addEventListener('hashchange', fromHash);
}
function fromHash() { const m = location.hash.match(/item=([\w-]+)/); if (m && ITEMS.some(i => i.id === m[1])) openItem(m[1]); }

(async () => {
  try {
    await load();
  } catch (e) {
    document.body.insertAdjacentHTML('beforeend', `<div class="banner" style="position:fixed;top:70px">Could not load map data. ${esc(e.message)}</div>`);
    return;
  }
  initMap(); bind(); syncControls(); initSearch(); render(); fromHash();
})();
})();
