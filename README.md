[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Sakura486-prog/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Sakura486-prog/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble's Great Escape — a turkey runs from Thanksgiving dinner

A complete original turkey escape game, entered in the
[make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01):
a turkey flees Thanksgiving dinner across 4 stages — Farmyard, Barn,
Kitchen, Forest Edge — running 1200 m to freedom while the farmer chases.

The farmer's "heat" meter rises as he closes in. Obstacles along the way:
fences, hay, mud, pumpkins, pitchforks, barrels, the oven, a swinging
carving knife, and logs. Corn is worth +50, golden feathers +150. Three
lives; get caught and it's CAUGHT!, reach the forest and it's ESCAPED! —
both end screens offer a restart (Enter or click).

Controls: keyboard and mouse. Flap/jump (double-flap), sprint/dawdle,
duck/drop, and mouse glide. Title screen and HUD (score, distance, lives)
included. Sound is synthesised WebAudio only. The game is plain static
files with zero network requests — no fetch, no eval, no service worker,
no cookies, no localStorage.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

No build step, no dependencies. `game/` is `index.html` plus ES modules
(`src/main.js`, `world.js`, `render.js`, `input.js`, `audio.js`,
`config.js`, `random.js`, `shots.js`).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`. Running it twice writes identical bytes.

## Layout

- `game/` — the game
- `screenshots/` — 4 real renders of the game in a browser
- `main.ts` — the hand-in program
- `serve.ts` — local dev server
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT
