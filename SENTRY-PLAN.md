# MemoryRunner

> A browser-based runner where every memory cue you collect reveals a hidden door and reroutes the path, turning memory into the core mechanic rather than a cosmetic layer.

Task: MemoryRunner: browser runner where memory cues reveal hidden doors and reroute the path; better than generic runners by making memory the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic endless runners that treat memory as decoration: here, memory cues are the only way to open doors and change the route
- In-memory runners that execute once and exit: MemoryRunner keeps a persistent memory graph across runs that shapes the next run
- Claude-runner's scheduled continuity: MemoryRunner gives the runner a persistent memory store (localStorage/IndexedDB) that persists across sessions and levels

## Features
- Grid-based auto-runner: character auto-runs right, player taps/clicks to collect memory cues and trigger door reveals
- Memory cue system: collectible cues (icons/colors) that unlock hidden doors and reroute the path
- Persistent memory graph: cues and door states saved to IndexedDB, surviving page reloads
- Procedurally generated levels with seeded RNG so runs are reproducible and shareable
- Score = distance + cues collected + doors opened; combo multiplier for consecutive cues
- Difficulty ramp: speed and obstacle density increase with distance
- Pause/restart, keyboard (space/arrows) and touch controls
- Level select / endless mode, high-score table stored locally
- Minimal, dependency-free UI with a memory-log panel showing what the runner remembers

## Stack
Plain TypeScript + Canvas (no runtime deps), Vite for dev server, Vitest for unit tests, IndexedDB for persistence

## Becoming a plugin
Core logic (runner engine, memory graph, level generator, scoring) lives in a framework-free src/core module with no DOM imports; the browser UI is a thin shell that imports it. To wrap as a plugin, expose the core as an ES module (or npm package) and let the host app provide the canvas/input/persistence adapters; a minimal example plugin wrapper is included in examples/.

## Steps
- [x] 1. Scaffold project: npm init, install vite + vitest, add index.html, src/main.ts, src/core/, src/ui/, tests/
- [x] 2. Write core types and seeded RNG (mulberry32) in src/core/rng.ts with unit tests
- [x] 3. Implement level generator: grid path, obstacles, hidden doors, memory cues; unit test determinism by seed
- [x] 4. Implement memory graph: cue collection, door reveal rules, reroute logic; unit test each rule
- [x] 5. Implement runner engine: auto-run, collision, cue pickup, door trigger, score/combo; unit test with scripted inputs
- [x] 6. Implement persistence adapter: IndexedDB save/load of memory graph and high scores; unit test with fake-indexeddb
- [x] 7. Build canvas UI: render path, runner, cues, doors, HUD, memory-log panel; wire keyboard/touch input
- [x] 8. Wire game loop: requestAnimationFrame, pause/restart, difficulty ramp, game-over and restart flow
- [x] 9. Add level select / endless mode and local high-score table
- [x] 10. Add seeded shareable runs: URL hash encodes seed, load from hash on start
- [x] 11. Add accessibility pass: focus states, reduced-motion, high-contrast mode
- [x] 12. Write README with how to run (npm run dev), how to test (npm test), and how to turn the core into a plugin (import src/core, provide adapters)
- [x] 13. Make reroute actually change the path (e.g., splice/replace path segment or pathIndex) and have collision/scoring use the rerouted position
- [x] 14. Fix endless-mode auto-advance to cancel/guard stale setTimeout when the user restarts or changes seed
- [x] 15. Preserve cross-run memory in Engine.reset() (carry visitedSeeds/totals into the fresh MemoryGraph) and persist them on restart
- [ ] 16. Add a UI/smoke test (canvas render, input, persistence) and type-check examples/plugin.ts in the build
