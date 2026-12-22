# Ember Cove Grand Prix

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/adzinsyariif/best-kart-racer-1223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/adzinsyariif/best-kart-racer-1223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original pseudo-3D street racer that runs offline in a desktop browser —
plain canvas 2D, no libraries, no network requests, every sprite drawn in code.

Eight street cars race three laps of Ember Cove, a gritty street-racing district
under a burnt amber sky — chain-link fences, warehouses, graffiti billboards
and sodium lamps line a circuit with a climbing sweeper, a hairpin, S-curves
and a long final bend under the finish arch. Your car is a matte-black
sports coupe — enclosed cabin, tinted rear glass, twin orange stripes over
roof and trunk, GT wing, full-width LED tail bar, quad exhausts and amber
underglow; rivals run enclosed coupes in their own street liveries. A HEAT
wanted-star meter climbs as the race heats up, police light washes bleed
across the asphalt, and a film-grain amber-grey grade covers every screen
from the wanted-poster title to the podium. Drift through corners to charge a three-tier boost
(blue → orange → violet sparks), grab item boxes for an Ember Boost, a Street
Shield or a droppable Spike Pod — and watch the tide: on lap 3 the cove
floods the shoulders and the **Tide Gate** shortcut opens, lighting boost pads
down the back straight.

## Play

Serve the `game/` folder with any static server and open it in Chrome:

```sh
python3 -m http.server --directory game 8000
# then visit http://localhost:8000
```

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake |
| A D / ← → | Steer |
| Shift (while steering) | Drift — release for a tiered boost |
| Space | Use item |
| P | Pause |
| R | Restart |
| Enter / click | Start / race again |

## How it is built

- `game/src/track.js` — the circuit as projected road segments (curve +
  elevation), scenery placement, minimap outline.
- `game/src/physics.js` — car state, tiered drift boost, lap progress.
- `game/src/ai.js` — seven rivals: racing line, curve braking, rubber-banding,
  item use.
- `game/src/items.js` — item boxes and the three original items.
- `game/src/render.js` — pseudo-3D chase camera: amber-grey city parallax,
  chain-link fences, warehouses, WANTED billboards, police light wash,
  cracked asphalt, drift smoke and sparks, speed lines, film grain and
  vignette, flooded lap-3 shoulders and Tide Gate pads.
- `game/src/car.js` — the street coupes: rear chase view and podium mini.
- `game/src/hud.js` — HEAT stars, position, lap, arc speedometer, drift
  meter, item slot, minimap, standings, wanted-poster title, countdown,
  podium.
- `game/src/audio.js` — WebAudio synth: engine, pickup, boost, fanfare.
- `game/src/main.js` — game loop, states, input, race rules.

`node main.ts` copies `game/` and `screenshots/` to the output directory and
writes the judge's `dossier.json` (set `MAKEFUN_OUTPUT_DIR` outside the grader).

MIT licensed — see `LICENSE`.
