# Kampung Kickoff — 5v5 Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/irawananis3-pixel/mini-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/irawananis3-pixel/mini-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 2D top-down soccer game that plays offline in a desktop browser. Kampung FC (red) vs Pasar United (blue), 5 lawan 5, 2 menit, with passing, shooting, sprint stamina, goalkeeper AI, a cheering crowd, and a match that ends.

Made for make.fun's [“Make the best soccer game” bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static HTTP server — the game makes no network requests.

## Controls

- **Move:** WASD or arrow keys (you control the home player nearest the ball)
- **Pass:** X
- **Shoot:** Space, or click on the pitch to shoot toward the click
- **Sprint:** Shift (uses stamina; walk to recover)
- **Start / play again:** Enter or click

## Rules

- 2-minute match, clock on the scoreboard; most goals wins.
- After a goal the conceding team kicks off.
- Shots rise and fall; a high ball flies over players and cannot score under the bar.
- Sprinting drains stamina — a tired player runs slower.

## Files

- `game/` — the playable game as static files (`index.html` + ES modules in `src/`)
- `game/src/` — one job per file: `config`, `rng`, `input`, `physics`, `ai`, `audio`, `render`, `shots`, `main`
- `screenshots/` — 3–4 real renders of the game (first by name is the cover)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
