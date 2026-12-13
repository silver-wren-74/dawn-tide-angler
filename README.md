# Dawn Tide Angler — 8 species, 3 spots, 4 depths, tension-reel fights, counted day log & pier shop

[![make.fun entry](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/silver-wren-74/dawn-tide-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/silver-wren-74/dawn-tide-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete desktop-browser fishing game in plain static files — no build
step, no network, keyboard and mouse. One day runs from dawn (06:00) to
dusk (18:00) on a pier over cross-section water, and the light, the species
and the prices all move with the clock.

## How a cast works

1. **Choose where and how deep.** Three spots (Sunny Shallows, Kelp Bed,
   Deep Trench; keys `1`/`2`/`3` or click) and a depth dial (`↑`/`↓` or
   wheel) decide which of the 8 species can even be under the float. The
   King Tidefin only feeds at the trench before 08:00; Emberfin comes up
   at dusk; Glass Eel lives deep in the kelp.
2. **Charge and throw.** Hold `Space` or the mouse to charge cast power,
   release to cast. Longer casts reach deeper, rarer water.
3. **Read the bite.** Each species telegraphs through the float in its own
   tell pattern — three quick taps, a slow sink, stillness then the float
   vanishes. Strike on the big dip; mashing at nibbles scares the fish.
4. **Fight the surges.** Hold to reel, release when the fish turns and
   surges. The tension bar and the line itself change colour toward the
   red snap line; a fully slack line lets the fish shake free.
5. **Count it, sell it, gear up.** Every catch lands in the day log with
   weight, length, time, spot and value, and the log shows what the day
   was worth. The pier shop sells a Carbon Rod (longer casts), Braided
   Line (higher snap line), a Glow Lure (deep rarities bite twice as
   often) and Shrimp Bait (shorter waits).

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Screenshot poses of real play: `?shot=cover`, `?shot=bite`, `?shot=catch`,
`?shot=shop`. Hand-in check: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout (one job per file)

- `game/src/species.js` — the 8 species: habitat, hours, tells, fight, price, silhouette
- `game/src/water.js` — spots, the dawn-to-dusk clock, sky palettes, depth labels
- `game/src/cast.js` — cast power/distance, bite schedules, hook-set judging
- `game/src/tension.js` — the surge-and-tension fight model
- `game/src/shop.js` — day log ledger, selling, upgrades and their effects
- `game/src/render.js` — all drawing: sky, water, pier, fish, line, interface
- `game/src/shots.js` — deterministic screenshot states of real play
- `game/src/main.js` — game loop, input, sound, cast-to-catch flow
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. Original art, names and sound (oscillator blips, no files).
