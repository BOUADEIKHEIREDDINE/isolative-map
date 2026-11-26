"""Cut Rockstar's official Leonida map poster into a Leaflet tile pyramid.
Source: https://media-rockstargames-com.akamaized.net/VI/downloads/artwork_wallpapers/Leonida_Map_Poster_Printable.zip
(official free download from rockstargames.com/VI). Map imagery (c) Rockstar Games.
Usage: python3 tools/official/build_tiles.py Leonida_Map_Poster_Printable.jpg tiles
Writes tiles/{z}/{x}/{y}.webp (z0..5, 32 canvas px per map unit at z5), tiles/overview.webp and tiles/meta.json.
"""
import sys, os, json
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
CROP = (201, 200, 5574, 7700)          # inner map frame of the poster (excludes the white border + grid letters)
T, ZMAX = 256, 5
im = Image.open(src).convert('RGB').crop(CROP)
W, H = im.size
pad = im.getpixel((W - 2, H // 2))
canvas = Image.new('RGB', (T * 2 ** ZMAX, T * 2 ** ZMAX), pad)
canvas.paste(im, (0, 0))
for z in range(ZMAX, -1, -1):
    f = 2 ** (ZMAX - z)
    lvl = canvas if f == 1 else canvas.resize((canvas.width // f, canvas.height // f), Image.LANCZOS)
    nx, ny = -(-W // f // T) if W // f >= T else 1, -(-H // f // T) if H // f >= T else 1
    nx = (W // f + T - 1) // T; ny = (H // f + T - 1) // T
    for x in range(nx):
        os.makedirs(f'{out}/{z}/{x}', exist_ok=True)
        for y in range(ny):
            lvl.crop((x * T, y * T, x * T + T, y * T + T)).save(f'{out}/{z}/{x}/{y}.webp', 'WEBP', quality=82, method=4)
    print('z', z, nx, 'x', ny)
im.resize((W // 12, H // 12), Image.LANCZOS).save(f'{out}/overview.webp', 'WEBP', quality=85)
json.dump({'width': W, 'height': H, 'nativeZoom': ZMAX, 'unitsPerZ0Tile': 256, 'pxPerUnitAtNative': 32,
           'source': 'Rockstar Games official Leonida map poster (free download, rockstargames.com/VI)', 'pad': pad},
          open(f'{out}/meta.json', 'w'), indent=1)
