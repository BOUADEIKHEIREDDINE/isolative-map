"""Import gtadb.org GTA VI landmarks + in-game photos (CC BY 4.0, gtadb.org and contributors).
Real-life photos are NOT imported. Usage:
  python3 tools/data/import_gtadb_landmarks.py <gtadb clone> data/landmarks.json photos
Writes data/landmarks.json and photos/{id}.webp (960px) + photos/t/{id}.webp (320px thumbnails).
"""
import sys, os, json, re
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
src, out_json, out_dir = sys.argv[1:4]
d = json.load(open(os.path.join(src, 'map/data/6/landmarks.json')))
os.makedirs(os.path.join(out_dir, 't'), exist_ok=True)
def conv(lid):
    p = os.path.join(src, 'map/photos/6', f'{lid},ig.jpg')
    if not os.path.exists(p): return lid, None
    try:
        im = Image.open(p).convert('RGB')
        if im.width < 40 or im.height < 40: return lid, None
        full = im.copy(); full.thumbnail((960, 960), Image.LANCZOS); full.save(os.path.join(out_dir, f'{lid}.webp'), 'WEBP', quality=72, method=4)
        th = im.copy(); th.thumbnail((320, 320), Image.LANCZOS); th.save(os.path.join(out_dir, 't', f'{lid}.webp'), 'WEBP', quality=68, method=4)
        return lid, [full.width, full.height]
    except Exception as e:
        print('skip', lid, e); return lid, None
d = {k: v for k, v in d.items() if isinstance(v[1], list) and len(v[1]) == 2}   # skip landmarks without a position
with ProcessPoolExecutor() as ex:
    sizes = dict(ex.map(conv, d.keys(), chunksize=32))
TAGS_HIDE = re.compile(r'^(//|#|l\d+$)')
out = []
for lid, v in d.items():
    name, xy, _, real, _, _, tags = v[:7]
    parts = [p.strip() for p in name.split(',')]
    title = parts[0] if parts and parts[0] not in ('?', '') else 'Unnamed landmark'
    area = ', '.join(p for p in parts[1:] if p)
    tags = [t for t in (tags or []) if not TAGS_HIDE.match(t)]
    out.append([lid, round(xy[0], 1), round(xy[1], 1), title, area, real or '', tags, sizes.get(lid)])
json.dump({'source': {'name': 'GTA VI Landmarks Data (CC BY 4.0)', 'url': 'https://map.gtadb.org', 'license': 'https://creativecommons.org/licenses/by/4.0/',
                      'changes': 'Converted to compact JSON; in-game photos resized and re-encoded as WebP; real-life photos omitted.'},
           'landmarks': out}, open(out_json, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'landmarks,', sum(1 for o in out if o[7]), 'with photos')
