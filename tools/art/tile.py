"""Stitch rendered chunks (or any square map image) into a Leaflet tile pyramid.
Usage:
  python3 tools/art/tile.py chunks <chunkDir> <outTilesDir>          # from render.mjs output
  python3 tools/art/tile.py image  <yourMap.png> <outTilesDir>       # from any image
Produces <out>/{z}/{x}/{y}.webp for z=0..5 (8192px at z5) and <out>/overview.webp.
"""
import sys, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
mode, src, out = sys.argv[1:4]
FULL, T, ZMAX = 8192, 256, 5
if mode == 'chunks':
    n = 4; c = FULL // n
    img = Image.new('RGB', (FULL, FULL))
    for i in range(n):
        for j in range(n):
            img.paste(Image.open(os.path.join(src, f'c_{i}_{j}.png')).convert('RGB'), (i * c, j * c))
else:
    im = Image.open(src).convert('RGB'); s = max(im.size)
    sq = Image.new('RGB', (s, s), (11, 44, 70)); sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    img = sq.resize((FULL, FULL), Image.LANCZOS)
for z in range(ZMAX, -1, -1):
    size = T * 2 ** z
    lvl = img if size == FULL else img.resize((size, size), Image.LANCZOS)
    for x in range(2 ** z):
        os.makedirs(f'{out}/{z}/{x}', exist_ok=True)
        for y in range(2 ** z):
            lvl.crop((x * T, y * T, x * T + T, y * T + T)).save(f'{out}/{z}/{x}/{y}.webp', 'WEBP', quality=80, method=4)
    print('zoom', z, 'done')
img.resize((512, 512), Image.LANCZOS).save(f'{out}/overview.webp', 'WEBP', quality=82)
