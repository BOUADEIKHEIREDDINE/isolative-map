"""Import GTAVIMap's public dataset (data reuse is permitted by its author: 'You may reuse the data
collected by GTAVIMap, subject to the rights of the game's owners') and project it onto the official map.
Usage: python3 tools/official/import_data.py <dir with data/gtavi/*.json + locales_en.json> data/gtavi.json
"""
import sys, json, glob, math, os, re
src, out = sys.argv[1], sys.argv[2]
C = json.load(open(os.path.join(os.path.dirname(out), 'calibration.json')))
L = json.load(open(os.path.join(src, 'locales_en.json')))
def proj(X, Y):
    c, s = math.cos(C['t']), math.sin(C['t'])
    return (C['s'] * (c * X - s * Y) + C['ox'] - C['cropX'], -C['s'] * C['k'] * (s * X + c * Y) + C['oy'] - C['cropY'])
def tr(*keys):
    for k in keys:
        if not k: continue
        for cand in (f'base.{k}.name', f'menu.{k}', f'base.{k}', k):
            v = L.get(cand)
            if isinstance(v, str) and v.strip(): return v.strip()
    return None
def desc(*keys):
    for k in keys:
        if not k: continue
        for cand in (f'base.{k}.desc', f'base.{k}.description', f'base.{k}'):
            v = L.get(cand)
            if isinstance(v, str) and v.strip() and not cand.endswith('.name'): return v.strip()
    return None
GROUPS = [  # id, label, color, icon, visible by default
 ('collectible_cards', 'Collectible Cards', '#f2b134', 'card', 1), ('easter_eggs', 'Easter Eggs & Mysteries', '#5ee08a', 'eye', 1),
 ('exploration', 'Exploration & Collectibles', '#9d8cff', 'meteor', 1), ('waink_locations', 'WAiNK Scans', '#38c6d9', 'scan', 1),
 ('stunts', 'Stunts', '#ffa62b', 'ramp', 1), ('robberies', 'Robberies & Safes', '#ff4d6d', 'safe', 0),
 ('illegal_operations', 'Illegal Operations', '#c04dff', 'skull', 0), ('racing', 'Racing', '#ff7a3d', 'flag', 0),
 ('activities', 'Activities', '#7fd6c2', 'lotus', 0), ('sports', 'Sports', '#4dd0ff', 'ball', 0),
 ('style', 'Style & Shops', '#ff8ad8', 'style', 0), ('food_drink', 'Food & Drink', '#ffcf6b', 'food', 0),
 ('locations', 'Stores & Services', '#a3a3a3', 'shop', 0), ('points_of_interest', 'Points of Interest', '#e0e0e0', 'pin', 0),
 ('vehicles', 'Vehicles (unique, story, garages)', '#ff4d4d', 'car', 0),
]
GI = {g[0]: i for i, g in enumerate(GROUPS)}
VEH_COLOR = '#ff6b6b'
strings, sidx = [], {}
def S(v):
    if v is None: return -1
    if v not in sidx: sidx[v] = len(strings); strings.append(v)
    return sidx[v]
cats, cidx, markers, groups_extra = [], {}, [], {}
for f in sorted(glob.glob(os.path.join(src, 'data/gtavi/native-*.json'))):
    for c in json.load(open(f)):
        g = c['group']
        if g not in GI:
            if g.startswith('native_vehicle_'):
                if g not in groups_extra:
                    groups_extra[g] = len(GROUPS) + len(groups_extra)
                gi = groups_extra[g]
            else:
                print('unknown group', g); continue
        else:
            gi = GI[g]
        key = c['key']
        if key not in cidx:
            cidx[key] = len(cats)
            cats.append({'id': key, 'g': gi, 'name': tr(key) or key.replace('native_', '').replace('_', ' ').title(),
                         'collectible': bool(c.get('collectible')), 'size': c.get('collectionSize'),
                         'guide': c.get('guide'), 'n': 0, 'note': desc(c.get('markerDescriptionI18nKey'))})
        ci = cidx[key]
        for m in c['markers']:
            if m.get('hidden') or 'x' not in m or m.get('mapRegion', 'main') != 'main': continue
            px, py = proj(m['x'], m['y'])
            ik = m.get('i18nKey') or m['key']
            name = tr(m['key'], ik if ik != key else None)
            d = desc(m['key'], m.get('descriptionI18nKey'), ik)
            if d and (d == name or d == cats[ci]['name']): d = None
            markers.append([ci, round(px, 1), round(py, 1), m['key'], S(name), S(d), round(m.get('z', 0))])
            cats[ci]['n'] += 1
groups = [{'id': g[0], 'name': g[1], 'color': g[2], 'icon': g[3], 'on': g[4]} for g in GROUPS]
for g, i in sorted(groups_extra.items(), key=lambda x: x[1]):
    groups.append({'id': g, 'name': (tr(g) or g.replace('native_vehicle_', '').replace('_', ' ').title()), 'color': VEH_COLOR, 'icon': 'car', 'on': 0, 'veh': 1})
cats = [c for c in cats]
out_obj = {'source': {'name': 'GTAVIMap by jeanropke', 'url': 'https://jeanropke.github.io/GTAVIMap/',
                      'terms': 'Data reuse permitted by the author, subject to the rights of the game owners.'},
           'groups': groups, 'cats': cats, 'strings': strings, 'markers': markers}
json.dump(out_obj, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(groups), 'groups', len(cats), 'cats', len(markers), 'markers', len(strings), 'strings', os.path.getsize(out) // 1024, 'KB')
inb = sum(1 for m in markers if 0 <= m[1] <= 5374 and 0 <= m[2] <= 7500); print('inside map', inb)
