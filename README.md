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
- Shareable deep links (`#item=<id>`). Mobile layout. No external requests.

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
