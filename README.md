# The Last Beacon

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/xeraaGH/the-last-beacon/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/xeraaGH/the-last-beacon/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An entry for [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun.

## The game

You are the lighthouse. The fog sends things that hate the light — skitterers,
crawlers, armored hulks, splitters that burst into mites — and they crawl in
from the dark sea toward your rock. Aim the beam with the mouse, hold click to
burn them. Anything that reaches the rock bites it and costs a life.

One rule, learned in ten seconds: keep the beam on what crawls. The depth sits
in the scoring. A kill close to the rock pays up to triple a kill out at the
edge of the dark. Chained kills build a combo. Hold Shift to overcharge the
lamp — three times the points, three times the heat — and an overheated lamp
locks until it cools, so the brave shot is also the risky one.

- **Score** top centre, **lives** as lamps top left, **wave** top right, lamp
  heat along the bottom, and a game-over screen with the final score.
- Waves escalate in readable patterns: skitterers first, then crawlers, hulks
  from wave 3, splitters from wave 4.
- Every sound is synthesized with WebAudio. No audio files, no network, no
  libraries — plain canvas and ES modules under `game/`.

## Controls

| Input | Does |
| --- | --- |
| Mouse | Aims the beam |
| Hold left click / Space | Burns the beam |
| Hold Shift / right click | Overcharges (3x points, 3x heat) |
| Arrow keys | Aim without the mouse |
| R | Instant restart |
| P | Pause |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is plain static files: `game/index.html` opens in desktop Chrome and
plays with no network request.

## Layout

- `game/src/config.js` — every tuning number in one place
- `game/src/rng.js` — seeded random for the screenshot scenes
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/input.js` — mouse and keyboard
- `game/src/creatures.js` — enemy types, wave plans, crawling
- `game/src/beam.js` — the beam cone, heat, overcharge
- `game/src/render.js` — everything drawn: sea, fog, lighthouse, HUD
- `game/src/game.js` — phases, waves, scoring, lives
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — bootstrap and frame loop
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game's own code; the first by name is
  the cover
