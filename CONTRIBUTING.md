# Contributing

Every entry has a **status** and a **precision**:

| field | values | meaning |
|---|---|---|
| `status` | `reported` | named by one public source, not yet confirmed in-game here |
| | `verified` | confirmed in-game by a contributor (screenshot provided) |
| `precision` | `exact` (has `pos`) / `region` / `unplaced` | how well we know where it is |

## Add an exact position
1. Open the item on the site → **📍 I know the exact spot**.
2. For accuracy, first load your own full-map screenshot under **◧ Layers**.
3. Click the spot → **Submit on GitHub**. Attach a screenshot as proof.

Coordinates are `{x, y}` in 0–1000, origin top-left, relative to the full,
uncropped in-game map.

## Rules
- Write descriptions in your own words. Never paste text from other guides or wikis.
- Credit your source (`source` key in `data/meta.json`).
- Only your own screenshots. No ripped game files, map tiles or logos.
- No story spoilers.
- Run `node tools/validate.mjs` before opening a PR.
