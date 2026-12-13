# best-maze-game-20261212-1200

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Sandivisi/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Sandivisi/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lantern Labyrinth — Ember Exit.** A moonlit hedge-maze game: you are the
lantern keeper, and every garden hides its brass key in a dead end while the
golden Ember Exit stands chained across the maze. The map on the right fills
in corridor by corridor as you explore, your footprints glow behind you, and
the run is counted the whole way — time, steps against par, gems, penalties
and score.

Wrong turns cost: thorn snares in the dead ends add 5 seconds, violet wisps
that drift (and hunt) through the corridors add 8 seconds and dump you back
at your chalk mark or the garden gate. Three limited tools bend the route:
a **flare** (F) paints the true path in gold sparks, a **hedge chisel** (C)
cuts a brand-new shortcut through the wall you face, and a **chalk mark** (X)
plants a point you can snap back to. Ember gems (+150) reward detours.
Gardens grow level by level — wider mazes, more wisps, more thorns, fewer
flares — from First Hedge to The Ember Heart and beyond.

## How to play

- **Arrows / WASD** — walk the corridors (or **click** a corridor to walk there)
- **F** or Space — fire a lantern flare · **C** — chisel the faced hedge · **X** — drop / recall chalk mark
- **R** — restart the level · **N** — next garden after clearing one
- Find the brass key, then reach the EXIT arch. Click the tool buttons too.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in desktop Chrome
```

Static files only — Canvas 2D, synthesized sound, no libraries, no network.
`node main.ts` (with `MAKEFUN_OUTPUT_DIR` set) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
