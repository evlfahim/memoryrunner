// Minimal plugin wrapper: the host app provides canvas/input/persistence adapters.
// The core (src/core) is framework-free and has no DOM imports.
import { generateLevel, RunnerEngine, MemoryPersistence } from '../src/core/index';
import type { PersistenceAdapter } from '../src/core/index';

export interface MemoryRunnerPluginOptions {
  seed: number;
  persistence?: PersistenceAdapter;
}

export function createMemoryRunner({ seed, persistence = new MemoryPersistence() }: MemoryRunnerPluginOptions) {
  const level = generateLevel(seed);
  const engine = new RunnerEngine(level);

  return {
    engine,
    step(dt: number) { engine.update(dt); return engine.events.splice(0); },
    jump() { engine.jump(); },
    pause() { engine.pause(); },
    resume() { engine.resume(); },
    restart() { engine.reset(); },
    get finished() { return engine.finished; },
    get dead() { return engine.dead; },
    async save() {
      await persistence.saveMemoryGraph({
        visitedSeeds: [...engine.memory.visitedSeeds],
        totalCuesCollected: engine.score.cuesCollected,
        totalDoorsOpened: engine.score.doorsOpened,
      });
      await persistence.saveHighScore({
        seed, score: engine.score.total, distance: engine.score.distance,
        cuesCollected: engine.score.cuesCollected, doorsOpened: engine.score.doorsOpened,
        date: new Date().toISOString(),
      });
    },
  };
}
