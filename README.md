# Isolative Map: GTA VI interactive map

**Live:** https://bouadeikheireddine.github.io/isolative-map/

A free, fast, no-ads interactive map of Leonida for Grand Theft Auto VI. It uses **Rockstar's official
Leonida map** and **15,084 exact game-data locations**: all 480 collectible cards (18 sets), easter eggs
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
- Map styles (Day / Dusk / Night / Vintage / Mono), minimap, personal markers, deep links (`#m=<key>`), mobile layout.

## Sources
- **Map imagery:** © Rockstar Games, the official *Leonida Map* poster released as a free download on
  rockstargames.com/VI (`Leonida_Map_Poster_Printable.zip`). Tiled by `tools/official/build_tiles.py`.
- **Location data:** [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) by jeanropke. Its author permits reuse of
  the collected data, subject to the rights of the game's owners. Imported by `tools/official/import_data.py`.
  The code of that site is **not** used; this project's code is original.
- **Calibration:** game-world coordinates are projected onto the poster with a fitted similarity transform
  (`data/calibration.json`): 96.3% of 765 land-only reference POIs fall on land in the poster.

## Rebuild
```sh
python3 tools/official/build_tiles.py Leonida_Map_Poster_Printable.jpg tiles
python3 tools/official/import_data.py <dir with data/gtavi/*.json + locales_en.json> data/gtavi.json
node tools/validate.mjs
python3 -m http.server 8000
```
