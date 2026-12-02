[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/zziayindu/sprout-hollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/zziayindu/sprout-hollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sprout Hollow — a four-season garden game

An original gardening game built for the [best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on make.fun ($100 prize, 50 paid places).

You run a little garden through 28 days and four seasons. Twelve plots in four beds, six original crops — Sunpetal, Cloudbean, Ember Pepper, Moonmelon, Frostberry and Glowpumpkin — each with its own grow time, price and favourite season. Plant seeds, water them with the watering can, watch them grow through five visible stages, and harvest them when the golden READY tag appears. A crop pays double in its favourite season, rain waters everything for free, and every new season brings fresh seeds. Reach 150 coins by the end of winter for three stars.

## How to play

- **Mouse:** click a seed in the left panel (or press 1–6), then click an empty plot to plant. Click the watering can (W) and a plot to water it. Click the basket (B) and a golden READY plot to harvest.
- **Keys:** 1–6 pick a seed · W watering can · B basket · Space end the day · H help · M sound · R restart.
- **Seeds:** buy more with the +BUY button in the seed list, or save one back from every harvest.
- **Goal:** 150 coins in 28 days. Watered crops grow overnight; dry crops wait, they never die.

## Play it

Open `game/index.html` in a desktop browser — the game is plain static files, no build step, no network request. Or serve it locally:

```
node serve.ts 8080
```

then open http://localhost:8080.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (Node 22, standard library only).
- `game/index.html` — the page; `game/src/` holds the game's own source, one job per file: `crops.js` (crop catalogue and seasons), `layout.js` (screen geometry), `garden.js` (state and rules), `render.js` (all canvas drawing), `input.js` (mouse and keyboard), `audio.js` (WebAudio blips), `rng.js` (seeded random), `main.js` (boot and loop).
- `screenshots/` — four real renders of the game's own code: summer cover, spring planting, autumn harvest, winter frostberries.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `shoot.mjs` / `playtest.mjs` — the maker's own screenshot and playtest drivers (CDP + headless Chrome).

## License

MIT — see `LICENSE`.
