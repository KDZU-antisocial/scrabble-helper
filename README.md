# Scrabble Helper

A browser-based Scrabble word finder and board sketchbook. Enter the tiles in your rack, optionally pin letters already on the board, and get every legal word from the SOWPODS dictionary — sorted by score.

**Live demo:** deploy `dist/` to [Cloudflare Pages](#cloudflare-pages-recommended) or any static host.

## Features

### Word Finder

- Type your rack (e.g. `RETINAS`) — `?` is a blank tile
- **Board tiles** — letters already on the board that your word plays through (left-aligned). Example: rack `RETINAS` + board tile `G` → GET, GAS, GAIN, GAINER, GAINERS…
- Use a **space** before a letter to shift its position (e.g. `" G"` = G at position 2)
- Results grouped by length, sorted by raw letter score
- Golden tiles = from your rack · gray-blue tiles = already on the board

### Sketchbook

- Full 15×15 board with premium squares (TW/DW/TL/DL)
- Click a cell, type to place tiles, arrow keys to move, Tab to toggle across/down
- Highlight a run (direction + length) and see every word that fits the pattern + your rack
- Multiple named sketches saved automatically in `localStorage`

## Quick start

```bash
git clone git@github.com:KDZU-antisocial/scrabble-helper.git
cd scrabble-helper
npm install
npm run dev          # http://localhost:5173
```

```bash
npm run build        # → dist/  (static site, ready to deploy)
npm run preview      # serve dist/ locally
npm run check        # svelte-check + TypeScript
```

## Tech stack

| | |
|---|---|
| Framework | [SvelteKit](https://svelte.dev/docs/kit) (Svelte 5, runes) |
| Build | [Vite](https://vite.dev) |
| Styles | [Tailwind CSS v4](https://tailwindcss.com) |
| Output | [`@sveltejs/adapter-static`](https://svelte.dev/docs/kit/adapter-static) → `dist/` |
| Dictionary | SOWPODS (267,751 words), loaded from `static/sowpods.txt` on first paint |

## Deploy

`npm run build` produces a fully static `dist/` directory.

### Cloudflare Pages (recommended)

```bash
npx wrangler pages deploy dist
```

Or connect the repo in the Cloudflare dashboard:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Build output directory | `dist` |

### Cloudflare Worker / R2 (static assets)

R2 alone does not serve `index.html` for `/`. Use a Worker with the Static Assets binding:

```toml
# wrangler.toml
name = "scrabble-helper"
compatibility_date = "2025-10-01"

[assets]
directory = "./dist"
not_found_handling = "single-page-application"
```

```bash
npm run build
npx wrangler deploy
```

## Project layout

```
src/
├── app.css
├── lib/
│   ├── scrabble.ts          # letter values, board premiums
│   ├── dictionary.ts        # SOWPODS loader
│   ├── wordFinder.ts        # anagram + board-tile search
│   └── components/
│       ├── Tile.svelte
│       ├── WordFinder.svelte
│       └── Sketchbook.svelte
└── routes/
    ├── +layout.ts           # prerender = true, ssr = false
    └── +page.svelte
static/
└── sowpods.txt              # SOWPODS dictionary (~2.6 MB)
```

## Limitations (by design)

- Scores are **letter-only** — no DL/TL/DW/TW board bonuses in the score column
- Sketchbook does **not** validate cross-words against the rest of the board; it's a thinking tool, not a rules engine

## License

MIT — see [LICENSE](LICENSE).
