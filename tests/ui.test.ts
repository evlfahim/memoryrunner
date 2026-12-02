// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { generateLevel } from '../src/core/level';
import { RunnerEngine } from '../src/core/engine';
import { MemoryPersistence } from '../src/core/persistence';
import { drawScene } from '../src/ui/renderer';
import { renderMemoryLog } from '../src/ui/memoryLog';
import { renderLevelSelect } from '../src/ui/levelSelect';
import { renderHighScores } from '../src/ui/highScores';

function makeCtx() {
  const calls: string[] = [];
  const handler = {
    get(_t: unknown, prop: string) {
      if (prop === 'canvas') return null;
      if (typeof prop === 'string' && !['fillStyle','strokeStyle','font','lineWidth','textAlign','textBaseline'].includes(prop)) {
        return (..._a: unknown[]) => { calls.push(prop); };
      }
      return undefined;
    },
    set(_t: unknown, prop: string, v: unknown) { calls.push(`set:${prop}`); return true; },
  };
  return new Proxy({}, handler) as unknown as CanvasRenderingContext2D;
}

describe('UI smoke', () => {
  let engine: RunnerEngine;
  beforeEach(() => {
    const level = generateLevel(42);
    engine = new RunnerEngine(level);
  });

  it('draws a scene without throwing', () => {
    const ctx = makeCtx();
    expect(() => drawScene(ctx, {
      level: engine.level, path: engine.path, state: engine.state, score: engine.score,
      memory: engine.memory, jumping: false, jumpTimer: 0, jumpDuration: 0.45,
      paused: false, finished: false, dead: false, time: 1,
    }, 800, 600)).not.toThrow();
  });

  it('renders memory log, level select and high scores', () => {
    const log = document.createElement('div');
    renderMemoryLog(log, engine.memory, engine.score, 42);
    expect(log.innerHTML).toContain('Memory Log');

    const sel = document.createElement('div');
    const onSelect = vi.fn();
    renderLevelSelect(sel, { seeds: [1, 42], currentSeed: 42, mode: 'level', onSelect });
    const seedBtn = Array.from(sel.querySelectorAll('button')).find(b => b.textContent === '1')!;
    seedBtn.click();
    expect(onSelect).toHaveBeenCalledWith(1, 'level');

    const scores = document.createElement('div');
    renderHighScores(scores, [{ seed: 42, score: 100, distance: 10, cuesCollected: 2, doorsOpened: 1, date: '2026-01-01' }], 10);
    expect(scores.innerHTML).toContain('High Scores');
  });

  it('simulates input: jump and engine step', () => {
    engine.jump();
    expect(engine.jumping).toBe(true);
    engine.update(0.1);
    expect(engine.state.distance).toBeGreaterThanOrEqual(0);
  });

  it('persists memory graph and high scores via adapter', async () => {
    const p = new MemoryPersistence();
    await p.saveMemoryGraph({ visitedSeeds: [42], totalCuesCollected: 1, totalDoorsOpened: 1 });
    await p.saveHighScore({ seed: 42, score: 50, distance: 5, cuesCollected: 1, doorsOpened: 1, date: '2026-01-01' });
    const graph = await p.loadMemoryGraph();
    expect(graph?.visitedSeeds).toEqual([42]);
    const scores = await p.loadHighScores(10);
    expect(scores).toHaveLength(1);
  });
});
