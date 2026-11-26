# Isolative Map: an unofficial GTA VI companion map

**Live:** https://bouadeikheireddine.github.io/isolative-map/

A free, fast, no-ads, no-tracking fan map for Grand Theft Auto VI: collectibles,
anomalies, easter eggs, unique cars and more. It has filters, search, progress
tracking and a contribution workflow built around honest data.

> Unofficial fan project. Not affiliated with Rockstar Games or Take-Two Interactive. See [LEGAL.md](LEGAL.md).

## Features
- 15 categories in 5 groups. Toggle a category, or click **only** to isolate it.
- Filters: to-find / collected, region, position precision, verified-only.
- Instant search (`/`) across names, areas, card sets and hints.
- Progress tracking per category and overall. Stored locally, with export/import.
- Every entry shows **reported vs verified** and **exact / region-level / unplaced**, with a linked source.
- **Your own map layer:** load a screenshot of the in-game map. It stays on your device, so pins line up exactly.
- Place exact pins and submit them for review with one click (prefilled GitHub issue).
- Personal markers: right-click or long-press the map; drag to move.
- Animated UI: intro, region spotlight on hover/click, map styles (Day / Dusk / Night / Vintage / Mono),
  minimap, coordinates HUD, confetti on collect, progress dashboard.
- Shareable deep links (`#item=<id>`). Mobile layout. No external requests.

## The map
`tiles/` holds an **original illustrated atlas**: terrain relief, shallow water, farmland, wetlands,
city blocks, highways and bridges. It is generated procedurally by `tools/art/generate.mjs`, rendered
at 8192 px by headless Chrome (`tools/art/render.mjs`) and cut into a 6-level tile pyramid
(`tools/art/tile.py`). Region layout follows the publicly named regions, but **the geography is
approximate**. It is not the in-game map.

```sh
node tools/art/generate.mjs /tmp/map.svg data/geo.json
node tools/art/render.mjs /tmp/map.svg /tmp/chunks      # needs puppeteer-core + Chrome
python3 tools/art/tile.py chunks /tmp/chunks tiles
```

### Using a real game map image (your decision, your risk)
Players can already load their own screenshot in the browser (Layers → *My own map screenshot*).
It never leaves their device. To *host* a game map for everyone instead:
```sh
python3 tools/art/tile.py image path/to/full_map.png tiles-game
# then set "gameTiles": true in data/meta.json
```
Hosting Rockstar's map artwork is the single biggest IP risk for a fan site. Rockstar has tolerated
non-commercial fan maps, but it can request removal at any time. Only do this if you accept that,
keep the site non-commercial, and take it down promptly if asked.

## Run locally
```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tools/validate.mjs        # validate data
```
Plain HTML/CSS/JS with vendored Leaflet. No build step.

## Data
- `data/meta.json`: regions, category definitions, sources.
- `data/items.json`: entries (generated from `tools/seed.py`, then curated by PRs).

See [CONTRIBUTING.md](CONTRIBUTING.md).
