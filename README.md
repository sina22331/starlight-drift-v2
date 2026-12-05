# Starlight Drift II — The Far Lanterns

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/sina22331/starlight-drift-v2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/sina22331/starlight-drift-v2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A quiet space exploration game for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Fly the survey skiff *Firefly* across the Lantern Belt — nine hand-placed worlds in three rings around the star Vella: the lava rivers of Emberfall, the glass seas of Tideglass, the drifting Cinder Reef, the silent arches of the Hollow Choir, the frost gardens of Pale Garden, the derelict Long Relay, the bright Far Lantern, the warm-hearted Marrow Deep, and the ringed ice giant Sable Drift.

Scan them, mine their reefs, take expedition contracts from the Harborlight board, and spend what you earn on a better engine, a bigger tank, a deeper scanner. Chart all nine and deep space opens — new signals keep answering, further and further out, each one fading in six SOL.

There is no game over here. Fuel is a decision, not a punishment: run dry and Harborlight sends a tug to tow you home, gently.

## Run it

Serve `game/` with any static server and open it in a desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

No build step, no network requests: every script is a file under `game/` and the music is synthesized live with WebAudio.

## Play

- **W / ↑** — thrust (burns fuel; coasting is free, so every burn is a choice)
- **A / D** — steer, **S** — brake
- **E** — scan the nearest site in range; scan again at a reef to mine ore
- **Click a world** (on the map or in the star-chart list) — set a navigation beacon
- **F** — dock at Harborlight Station to refuel, sell ore and buy upgrades
- **ENTER** — enter deep space once the chart is complete
- **M** — toggle the ambient music

The star chart (top left) lists every site and its distance — click one to set a beacon. The discovery log (bottom left) records everything you find. Contracts (bottom right) pay credits for focused flying: chart a ring, recover relics, haul ore, listen to the deep.

## What is original

Everything here is original: the Lantern Belt and its nine named worlds, the skiff Firefly, Harborlight Station, the contract board, and the music — a slow synthesized pad with sparse pentatonic plucks, written for this game. All art is procedural canvas painting; there are no borrowed images, sounds or names.

## Layout

- `game/index.html` — the page, HUD panels and styles
- `game/src/main.js` — bootstrap, game state and the game loop
- `game/src/world.js` — the Lantern Belt: sites, rings, nebulae, deep-space signals
- `game/src/ship.js` — skiff physics, fuel and the rescue tow
- `game/src/scan.js` — scanning, discoveries and reef mining
- `game/src/contracts.js` — the expedition contract board
- `game/src/render.js` — all canvas painting: sky, worlds, station, ship, effects
- `game/src/audio.js` — synthesized ambient music and chimes (WebAudio, no files)
- `game/src/ui.js` — HUD, discovery log, contracts, dock panel, banners
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — deterministic `?shot=` scenes used for the screenshots
- `game/src/rng.js` — seeded random numbers
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game in a browser

## License

MIT — see [LICENSE](LICENSE).
