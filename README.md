# Isolative Map: GTA VI interactive map

**Live:** https://bouadeikheireddine.github.io/isolative-map/

A free, fast, no-ads interactive map of Leonida for Grand Theft Auto VI. It uses the **open GTA VI in-game-style map tiles from gtadb.org** (CC BY 4.0, zoom 0–6, street level)
and **15,084 exact game-data locations**: all 480 collectible cards (18 sets), easter eggs
(Vice City Portal, UFO Abduction, Skunk Ape, Giant Crab, Presidential Bunkers…), WAiNK scans,
meteorites, Kenton's treasures, stunt jumps, under-the-bridge flights, 374 safes, robberies,
illegal operations, races, shops, and ~10,000 vehicle spawns across 32 classes.

> Unofficial fan project. Not affiliated with Rockstar Games or Take-Two Interactive. See [LEGAL.md](LEGAL.md).

## Features
- Canvas marker engine: 15k markers rendered smoothly; dots when zoomed out, icon pins when zoomed in.
- 47 groups / 517 categories with group toggles, per-category "only", category filter, and defaults.
- Search everything (`/` or `Ctrl K`): markers and whole categories, with highlighting.
- Collected tracking per marker (right-click a marker to toggle), set progress (for example 12/36 Jack of Hearts),
  stats dashboard, confetti and a trophy on set completion, export/import backup.
- "In view" list that follows the map, hover tooltips, previous/next-in-set navigation (←/→).
- Live in-game X/Y coordinates under the cursor; each marker shows its X/Y/Z.
- Photos on markers (own or nearest landmark, with distance), lightbox, thumbnails in tooltips and lists.
- Money Makers guide (vaults, safes, jewelry stores, towable ATMs, robberies, treasure, criminal work).
- Map styles (Day / Dusk / Night / Vintage / Mono), minimap, personal markers, deep links (`#m=<key>`), mobile layout.

## Sources
- **Map tiles:** "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org", gtadb.org and all contributors
  (repo: https://github.com/rolux/gtadb.org, `maps/tiles/6/day`). Re-hosted unmodified in `tiles/`, plus a
  downsampled `tiles/overview.webp`. See `tiles/LICENSE-DATA.txt` and `tiles/SOURCE.txt`.
- **Location data:** [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) by jeanropke. Its author permits reuse of
  the collected data, subject to the rights of the game's owners. Imported by `tools/data/import_gtavimap.py`.
  The code of that site is **not** used; this project's code is original.
- **Landmarks & photos:** "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org", gtadb.org and all contributors:
  4,362 landmarks and 2,602 in-game photos (resized to WebP in `photos/`; real-life photos not used). Every marker
  shows its own photo or the nearest landmark photo within 150 m, labelled with the distance.
  Imported by `tools/data/import_gtadb_landmarks.py`.
- All three use **in-game world coordinates**, so markers line up exactly with no calibration.

## Rebuild
```sh
# tiles: sparse-clone rolux/gtadb.org and copy maps/tiles/6/day/* into tiles/
git clone --depth 1 --filter=blob:none --sparse https://github.com/rolux/gtadb.org.git /tmp/gtadb
git -C /tmp/gtadb sparse-checkout set --no-cone /maps/tiles/6/day/ /LICENSE-DATA
cp -r /tmp/gtadb/maps/tiles/6/day/. tiles/
python3 tools/data/import_gtavimap.py <dir with data/gtavi/*.json + locales_en.json> data/gtavi.json
node tools/validate.mjs
python3 -m http.server 8000
```
