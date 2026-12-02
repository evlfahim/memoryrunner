# Changelog

## 0.1.0

Initial release.

- Grid-based auto-runner with tap/click/Space/arrow-key/touch controls
- Memory cue system (sight / sound / touch / smell / taste) that reveals hidden doors and reroutes the path
- Persistent memory graph in IndexedDB (visited seeds, totals), surviving reloads
- Procedurally generated levels with seeded RNG (mulberry32) — reproducible, shareable runs via URL hash (`#seed=42`)
- Score = distance + cues + doors, with combo multiplier for consecutive cues
- Difficulty ramp: speed and obstacle density increase with distance
- Pause/restart, level select / endless mode, local high-score table
- Memory-log panel showing what the runner remembers
- Accessibility: focus states, reduced-motion, high-contrast mode
- Framework-free core (`src/core`) with a minimal plugin wrapper example (`examples/plugin.ts`)
