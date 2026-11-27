"""Import gtadb.org GTA VI landmarks (CC BY 4.0, gtadb.org and contributors). Photos are not imported.
Usage:
  python3 tools/data/import_gtadb_landmarks.py <gtadb clone> data/landmarks.json
"""
import sys, os, json, re
src, out_json = sys.argv[1:3]
d = json.load(open(os.path.join(src, 'map/data/6/landmarks.json')))
d = {k: v for k, v in d.items() if isinstance(v[1], list) and len(v[1]) == 2}   # skip landmarks without a position
TAGS_HIDE = re.compile(r'^(//|#|l\d+$)')
out = []
for lid, v in d.items():
    name, xy, _, real, _, _, tags = v[:7]
    parts = [p.strip() for p in name.split(',')]
    title = parts[0] if parts and parts[0] not in ('?', '') else 'Unnamed landmark'
    area = ', '.join(p for p in parts[1:] if p)
    tags = [t for t in (tags or []) if not TAGS_HIDE.match(t)]
    out.append([lid, round(xy[0], 1), round(xy[1], 1), title, area, real or '', tags])
json.dump({'source': {'name': 'GTA VI Landmarks Data (CC BY 4.0)', 'url': 'https://map.gtadb.org', 'license': 'https://creativecommons.org/licenses/by/4.0/',
                      'changes': 'Converted to compact JSON. Photos not used.'},
           'landmarks': out}, open(out_json, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'landmarks')
