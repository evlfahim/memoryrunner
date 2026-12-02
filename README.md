# MemoryRunner

A browser-based runner where every memory cue you collect reveals a hidden door and reroutes the path — memory is the core mechanic, not a cosmetic layer.

![MemoryRunner desktop](docs/screenshots/desktop.png)

![MemoryRunner mobile](docs/screenshots/mobile.png)

## Why it's better than the alternatives

| | Generic endless runners | In-memory runners (execute once, exit) | Scheduled-continuity runners | **MemoryRunner** |
|---|---|---|---|---|
| Memory as mechanic | Decorative | Absent | Scheduled/external | **Core: cues open doors, doors reroute the path** |
| Persistence | None | None | Often none | **Persistent memory graph across runs & sessions (IndexedDB)** |
| Reproducible runs | Rare | Rare | Rare | **Seeded RNG — shareable runs via URL hash** |
| Scoring | Distance only | Distance | Distance | **Distance + cues + doors, combo multiplier** |

## Features

- Grid-based auto-runner: the runner auto-runs right; tap/click/Space to jump
- Memory cue system: collectible cues (sight / sound / touch / smell / taste) that reveal hidden doors and reroute the path
- Persistent memory graph: cues and door states saved to IndexedDB, surviving page reloads
- Procedurally generated levels with seeded RNG — runs are reproducible and shareable
- Score = distance + cues collected + doors opened, with a combo multiplier for consecutive cues
- Difficulty ramp: speed and obstacle density increase with distance
- Pause/restart, keyboard (Space/arrows) and touch controls
- Level select / endless mode, local high-score table
- Memory-log panel showing what the runner remembers
- Accessibility: focus states, reduced-motion, high-contrast mode

## Install and run

```bash
npm install
npm run dev      # start the dev server (Vite)
```

Open the printed URL (default `http://localhost:5173`).

Other scripts:

```bash
npm test         # unit test suite (Vitest)
npm run build    # type-check (tsc) + production build into dist/
npm run preview  # preview the production build
npm run typecheck # type-check src/, examples/ and tests/
```

## How to play

- The runner auto-runs to the right. Press **Space** / **ArrowUp** / **tap** to jump.
- Collect **memory cues**. Each cue reveals every hidden door that requires that sense; revealed doors with a reroute target reroute the path.
- Avoid obstacles. Score = distance + cues + doors, with a combo multiplier for consecutive cues.
- **P** pause/resume · **R** restart · **C** high-contrast mode · **Space** jump.
- Level select / endless mode, local high-score table, and shareable seeded runs (`#seed=42` in the URL).

## Tests

`npm test` runs Vitest over `tests/`. Core logic is tested without a DOM; persistence is tested with `fake-indexeddb`; UI smoke tests (canvas render, input, persistence) run under jsdom. `npm run build` type-checks `src/`, `examples/` and `tests/` with `tsc --noEmit` before building, so the plugin example can't silently go stale.

## Architecture

```
src/core/    Framework-free engine (no DOM imports)
  rng.ts        mulberry32 seeded RNG + helpers
  types.ts      domain types (Level, MemoryCue, HiddenDoor, ...)
  level.ts      procedural level generator (deterministic by seed)
  memory.ts     memory graph: cue collection, door reveal, reroute
  engine.ts     runner engine: auto-run, collision, score/combo, difficulty ramp
  persistence.ts  PersistenceAdapter interface + IndexedDB + in-memory impls
  highscores.ts  high-score sorting/formatting helpers
  share.ts       seed <-> URL hash encode/decode
src/ui/       Thin browser shell (canvas renderer, memory log, level select, high scores)
src/main.ts   wires core + UI + input + persistence
tests/        Vitest unit tests (core logic, no DOM)
examples/     minimal plugin wrapper example
```

## Turning the core into a plugin

The core is framework-free: it imports nothing from the DOM. A host app provides three adapters — canvas/rendering, input, and persistence — and drives the engine.

```ts
import { generateLevel, RunnerEngine, IndexedDBPersistence } from './src/core';

const level = generateLevel(42);
const engine = new RunnerEngine(level);
const persistence = new IndexedDBPersistence(); // or any PersistenceAdapter

// per frame:
engine.update(dt);
for (const ev of engine.events.splice(0)) { /* cue / door / reroute / obstacle / finish */ }

// on game over:
await persistence.saveMemoryGraph({
  visitedSeeds: [...engine.memory.visitedSeeds],
  totalCuesCollected: engine.score.cuesCollected,
  totalDoorsOpened: engine.score.doorsOpened,
});
await persistence.saveHighScore({
  seed: 42, score: engine.score.total, distance: engine.score.distance,
  cuesCollected: engine.score.cuesCollected, doorsOpened: engine.score.doorsOpened,
  date: new Date().toISOString(),
});
```

See `examples/plugin.ts` for a complete minimal wrapper. To ship as a package, export `src/core/index.ts` as an ES module and let the host provide the canvas/input/persistence adapters.

## Persistence

Memory graph (visited seeds, totals) and high scores are stored in IndexedDB (`memoryrunner` database). `MemoryPersistence` is the in-memory fallback for tests/SSR.
